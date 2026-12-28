// Landmarks -> model input, in the training format and un-mirrored image coordinates.
import type { NormalizedLandmark } from "@mediapipe/tasks-vision"

import { NCLS } from "./words"

export const T = 16 // frames sampled uniformly over the whole sign
const NL = 75 // 0-32 pose, 33-53 the signer's left hand, 54-74 the right hand
const FR = NL * 4 // x, y, z, visibility; a hand has 1 there, or all zeros if not detected

export type Calibration = "auto" | "4:3" | "16:9" | "off"
export type Points = NormalizedLandmark[]

export interface Tracked {
  pose?: Points
  left?: Points
  right?: Points
}

export interface Frame {
  t: number
  f: Float32Array
  hasL: boolean
  hasR: boolean
}

export interface ClipOptions {
  xScale: number
  leftHanded: boolean
  tta: boolean
}

export const hasHands = (fr: Frame | null) => !!fr && (fr.hasL || fr.hasR)

// training mean of nose height in shoulder widths, used to undo camera aspect differences
const NOSE_RATIO_TRAIN = 0.864
const MAX_K_SAMPLES = 90

// The 3 deterministic temporal views of predict(tta=True) in the notebook.
const lin = (a: number, b: number) =>
  Array.from({ length: T }, (_, j) => Math.round(a + ((b - a) * j) / (T - 1)))
const TTA_VIEWS = [lin(0, 15), lin(1, 15), lin(0, 14)]

// Left/right mirror permutation, identical to FLIP_IDX in the notebook.
const FLIP = Array.from({ length: NL }, (_, i) => i)
const swap = (a: number, b: number) => {
  FLIP[a] = b
  FLIP[b] = a
}
for (const [a, b] of [
  [1, 4],
  [2, 5],
  [3, 6],
  [7, 8],
  [9, 10],
])
  swap(a, b)
for (let k = 0; k < 11; k++) swap(11 + 2 * k, 12 + 2 * k)
for (let i = 0; i < 21; i++) swap(33 + i, 54 + i)

// hand labels are normally right, this guards against swaps
function assignHands(
  pose: Points,
  L?: Points,
  R?: Points
): [Points | undefined, Points | undefined] {
  const d = (a: NormalizedLandmark, b: NormalizedLandmark) =>
    (a.x - b.x) ** 2 + (a.y - b.y) ** 2
  const lw = pose[15]
  const rw = pose[16]
  if (L && R)
    return d(L[0], rw) + d(R[0], lw) < d(L[0], lw) + d(R[0], rw)
      ? [R, L]
      : [L, R]
  const h = L || R
  if (!h) return [undefined, undefined]
  const dl = d(h[0], lw)
  const dr = d(h[0], rw)
  if (L && dr < 0.4 * dl) return [undefined, L]
  if (R && dl < 0.4 * dr) return [R, undefined]
  return [L, R]
}

export function toFrame(res: Tracked, t: number): Frame | null {
  const { pose } = res
  if (!pose) return null
  const f = new Float32Array(FR)
  const put = (pts: Points, n: number, off: number, w?: number) => {
    for (let i = 0; i < n; i++) {
      const p = pts[i]
      f.set([p.x, p.y, p.z, w ?? p.visibility ?? 1], (off + i) * 4)
    }
  }
  put(pose, 33, 0)
  const [L, R] = assignHands(pose, res.left, res.right)
  if (L) put(L, 21, 33, 1)
  if (R) put(R, 21, 54, 1)
  return { t, f, hasL: !!L, hasR: !!R }
}

// Estimates how much the camera stretches x compared with the training videos.
export class Calibrator {
  private samples: number[] = []

  reset() {
    this.samples = []
  }

  add(pose: Points) {
    const n = pose[0]
    const a = pose[11]
    const b = pose[12]
    if (Math.min(...[n, a, b].map((p) => p.visibility ?? 1)) < 0.8) return
    const dy = (a.y + b.y) / 2 - n.y
    const dx = Math.abs(a.x - b.x)
    const sy = a.y - b.y
    const need = (dy / NOSE_RATIO_TRAIN) ** 2 - sy * sy
    if (dx < 1e-3 || need <= 0) return
    this.samples.push(Math.sqrt(need) / dx)
    if (this.samples.length > MAX_K_SAMPLES) this.samples.shift()
  }

  xScale(mode: Calibration, aspect: number) {
    if (mode === "off") return 1
    if (mode === "16:9") return aspect / (16 / 9)
    if (mode === "4:3" || this.samples.length < 10) return aspect / (4 / 3)
    const s = [...this.samples].sort((a, b) => a - b)
    return Math.min(2.5, Math.max(0.6, s[s.length >> 1]))
  }
}

export function buildBatch(frames: Frame[], o: ClipOptions) {
  const n = frames.length
  const clip = new Float32Array(T * FR)
  for (let j = 0; j < T; j++) {
    const src = frames[Math.round((j * (n - 1)) / (T - 1))].f
    for (let i = 0; i < NL; i++) {
      const at = (j * NL + (o.leftHanded ? FLIP[i] : i)) * 4
      const s = i * 4
      const x = src[s] * o.xScale
      clip[at] = o.leftHanded ? -x : x
      clip[at + 1] = src[s + 1]
      clip[at + 2] = src[s + 2] * o.xScale
      clip[at + 3] = src[s + 3]
    }
  }
  if (!o.tta) return { data: clip, batch: 1 }
  const data = new Float32Array(TTA_VIEWS.length * T * FR)
  TTA_VIEWS.forEach((view, v) =>
    view.forEach((src, j) =>
      data.set(clip.subarray(src * FR, (src + 1) * FR), (v * T + j) * FR)
    )
  )
  return { data, batch: TTA_VIEWS.length }
}

export function averageBatch(p: Float32Array, batch: number) {
  const out = new Float32Array(NCLS)
  for (let i = 0; i < batch; i++)
    for (let c = 0; c < NCLS; c++) out[c] += p[i * NCLS + c] / batch
  return out
}
