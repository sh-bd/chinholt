// MediaPipe HolisticLandmarker, on the GPU with an automatic CPU fallback.
import type { HolisticLandmarker } from "@mediapipe/tasks-vision"

import type { Tracked } from "./clip"

// must match the @mediapipe/tasks-vision version in package.json
const MP_WASM =
  "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.2.3/wasm"
const MP_MODEL =
  "https://storage.googleapis.com/mediapipe-models/holistic_landmarker/holistic_landmarker/float16/latest/holistic_landmarker.task"

export type Delegate = "GPU" | "CPU"

export class Tracker {
  delegate: Delegate = "GPU"
  onFallback?: () => void
  private landmarker: HolisticLandmarker | null = null
  private lastTs = 0
  private snap = document.createElement("canvas")
  private snapCtx = this.snap.getContext("2d")!

  async create(delegate: Delegate) {
    if (this.landmarker) {
      try {
        this.landmarker.close()
      } catch {
        // a broken graph can throw on close
      }
      this.landmarker = null
    }
    const mp = await import("@mediapipe/tasks-vision")
    const files = await mp.FilesetResolver.forVisionTasks(MP_WASM)
    try {
      this.landmarker = await mp.HolisticLandmarker.createFromOptions(files, {
        baseOptions: { modelAssetPath: MP_MODEL, delegate },
        runningMode: "VIDEO",
        minPoseDetectionConfidence: 0.5,
        minPosePresenceConfidence: 0.5,
        minHandLandmarksConfidence: 0.5,
      })
      this.delegate = delegate
    } catch (e) {
      if (delegate === "CPU") throw e
      console.warn("GPU tracker failed, using CPU:", e)
      await this.create("CPU")
    }
  }

  // fresh tracking state for a new clip
  reset() {
    return this.create(this.delegate)
  }

  // landmarks of the first person in the current video frame
  async track(v: HTMLVideoElement): Promise<Tracked> {
    // copy to a canvas: a video without a decoded frame reports 0x0 and crashes the graph
    const w = v.videoWidth
    const h = v.videoHeight
    if (!w || !h || v.readyState < 2) return {}
    // an earlier rebuild failed, try again
    if (!this.landmarker) await this.create(this.delegate)
    if (this.snap.width !== w || this.snap.height !== h) {
      this.snap.width = w
      this.snap.height = h
    }
    this.snapCtx.drawImage(v, 0, 0, w, h)
    // VIDEO mode needs increasing timestamps
    this.lastTs = Math.max(this.lastTs + 1, Math.round(performance.now()))
    try {
      const r = this.landmarker!.detectForVideo(this.snap, this.lastTs)
      return {
        pose: r.poseLandmarks[0],
        left: r.leftHandLandmarks[0],
        right: r.rightHandLandmarks[0],
      }
    } catch (e) {
      // a failed graph stays broken, so rebuild it and skip this frame
      console.warn("tracker error, rebuilding:", e)
      if (this.delegate === "GPU") this.onFallback?.()
      await this.create("CPU")
      return {}
    }
  }
}
