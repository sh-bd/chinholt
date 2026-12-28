// Camera or video -> landmarks -> sign segmentation -> model worker -> prediction.
import { createStore } from "@/lib/store"
import { percent } from "@/lib/utils"

import {
  averageBatch,
  buildBatch,
  Calibrator,
  hasHands,
  toFrame,
  type Calibration,
  type Frame,
  type Points,
  type Tracked,
} from "./clip"
import { COLORS, fillDots, HAND_LINES, strokeLines } from "./figure"
import { Tracker } from "./tracker"
import { fetchWords, filterWords, PLACEHOLDER_WORDS, type Word } from "./words"

const qs = new URLSearchParams(location.search)
const MODEL_URL = `model/chinholt_${qs.get("model") === "fp32" ? "fp32" : "int8"}.onnx`
const MIN_CONF = 0.2
const LIVE_EVERY = 0.25 // seconds between live guesses
const MAX_HISTORY = 12
const UPLOAD_FPS = 25

// One-sign mode: a sign = hands appear ... hands gone for END_GAP seconds.
const SEG = {
  START_FRAMES: 3,
  PRE_ROLL: 0.3,
  END_GAP: 0.45,
  POST_ROLL: 0.25,
  MIN_DUR: 0.6,
  MAX_DUR: 4.0,
}
const POSE_LINES = [
  [11, 12],
  [11, 13],
  [13, 15],
  [12, 14],
  [14, 16],
  [11, 23],
  [12, 24],
  [23, 24],
]

export type Mode = "auto" | "continuous"
export type Tone = "idle" | "loading" | "ready" | "error"
// empty: nothing on the stage, held: the last frame of a stopped camera or video
export type Stage = "empty" | "starting" | "live" | "analysing" | "held"

export interface Guess {
  index: number
  p: number
}
export interface Prediction {
  top: Guess[]
  sure: boolean
}
export interface Verdict {
  kind: "hit" | "near" | "miss"
  text: string
}

export interface Settings {
  mode: Mode
  tta: boolean
  leftHanded: boolean
  calib: Calibration
  window: number
}

export interface State {
  words: Word[]
  ready: boolean
  loadPct: number
  status: string
  tone: Tone
  stage: Stage
  drawn: boolean // the stage canvas holds a frame
  mirrored: boolean
  handL: boolean
  handR: boolean
  recording: string | null
  prediction: Prediction | null
  // live: a guess that can still change, final: the answer for a whole sign
  phase: "none" | "live" | "final"
  message: string
  history: (Guess & { key: number })[]
  target: number | null
  verdict: Verdict | null
  score: { hit: number; near: number; tries: number }
  topic: string
  query: string
  settings: Settings
  stats: string
}

const WAITING = "Waiting for a sign"
const RAISE_HANDS = "Raise your hands to sign"

export const store = createStore<State>({
  words: PLACEHOLDER_WORDS,
  ready: false,
  loadPct: 0,
  status: "Loading model",
  tone: "loading",
  stage: "empty",
  drawn: false,
  mirrored: false,
  handL: false,
  handR: false,
  recording: null,
  prediction: null,
  phase: "none",
  message: WAITING,
  history: [],
  target: null,
  verdict: null,
  score: { hit: 0, near: 0, tries: 0 },
  topic: "all",
  query: "",
  settings: {
    mode: "auto",
    tta: false,
    leftHanded: false,
    calib: "auto",
    window: 2,
  },
  stats: "",
})
const { get, set } = store

type Segment = {
  state: "idle" | "rec" | "wait"
  handRun: number
  start: number
  lastHand: number
}
const idleSegment = (): Segment => ({
  state: "idle",
  handRun: 0,
  start: 0,
  lastHand: 0,
})

const tracker = new Tracker()
const calibrator = new Calibrator()
let video: HTMLVideoElement
let canvas: HTMLCanvasElement
let ctx: CanvasRenderingContext2D
let worker: Worker
let stream: MediaStream | null = null
let modelReady = false
let trackerReady = false

let buffer: Frame[] = []
let seg = idleSegment()
let smooth: Float32Array | null = null
let lastGuess = 0
let fps = 0
let lastFrameT = 0
let lastStatsT = 0
let modelMs = 0

let inflight = false
let nextId = 1
let clipId = 0 // changes with every new clip, so late results are dropped
let pending = new Map<number, (p: Float32Array) => void>()

const nextFrame = () => new Promise(requestAnimationFrame)
const message = (e: unknown) => (e instanceof Error ? e.message : String(e))
// read while the video has a frame, a stopped camera reports 0x0
const currentXScale = () =>
  calibrator.xScale(get().settings.calib, video.videoWidth / video.videoHeight)
const setStatus = (status: string, tone: Tone) => set({ status, tone })
const setHands = (fr: Frame | null) =>
  set({ handL: !!fr?.hasL, handR: !!fr?.hasR })
const liveStatus = () =>
  get().settings.mode === "auto" ? RAISE_HANDS : "Continuous recognition"

// ------------------------------------------------------------ start-up
let started = false
export function startEngine() {
  if (started) return
  started = true
  fetchWords()
    .then((words) => words && set({ words }))
    .catch(() => {})
  boot().catch((e) => setStatus(`Startup failed: ${message(e)}`, "error"))
}

export function attachStage(c: HTMLCanvasElement, v: HTMLVideoElement) {
  canvas = c
  ctx = c.getContext("2d")!
  video = v
}

async function boot() {
  worker = new Worker(new URL("infer-worker.js", document.baseURI), {
    type: "module",
  })
  worker.onmessage = onWorker
  worker.onerror = (e) =>
    setStatus(`Model worker failed: ${e.message || "see console"}`, "error")
  worker.postMessage({ type: "init", url: MODEL_URL })

  tracker.onFallback = () =>
    setStatus("Graphics tracker failed, switching to CPU", "loading")
  await tracker.create(qs.get("delegate") === "cpu" ? "CPU" : "GPU")
  trackerReady = true
  readyCheck()
}

function readyCheck() {
  if (!modelReady) return
  if (trackerReady) {
    set({ ready: true })
    setStatus("Ready", "ready")
  } else if (get().tone !== "error") {
    setStatus("Loading hand and pose tracker", "loading")
  }
}

function onWorker(e: MessageEvent) {
  const m = e.data
  if (m.type === "progress") {
    set({ loadPct: Math.round((m.loaded / m.total) * 100) })
  } else if (m.type === "ready") {
    modelReady = true
    set({ loadPct: 100 })
    readyCheck()
  } else if (m.type === "result" || m.type === "error") {
    inflight = false
    const done = pending.get(m.id)
    pending.delete(m.id)
    if (m.type === "error") {
      console.error(m.message)
      setStatus(`Inference error: ${m.message}`, "error")
      return
    }
    modelMs = m.ms
    done?.(averageBatch(m.probs, m.batch))
  }
}

function classify(
  frames: Frame[],
  xScale: number,
  tta: boolean,
  done: (p: Float32Array) => void
) {
  if (!modelReady || frames.length < 4) return
  const { leftHanded } = get().settings
  const { data, batch } = buildBatch(frames, { xScale, leftHanded, tta })
  const id = nextId++
  pending.set(id, done)
  inflight = true
  worker.postMessage({ type: "run", id, data, batch }, [data.buffer])
}

// the answer for a whole sign, after the last live guess has come back
async function classifyFinal(
  frames: Frame[],
  xScale: number,
  tta: boolean,
  then: () => void
) {
  const clip = clipId
  while (inflight) await nextFrame()
  if (clip !== clipId) return
  classify(frames, xScale, tta, (p) => {
    showPrediction(p, "final")
    commit()
    then()
  })
}

// ------------------------------------------------------------ live camera
function cameraError(e: unknown) {
  if (!window.isSecureContext) return "Camera needs https:// or localhost"
  const name = e instanceof DOMException ? e.name : ""
  if (name === "NotFoundError") return "No camera found"
  if (name === "NotReadableError") return "Camera is in use by another app"
  return "Camera permission denied"
}

function releaseCamera() {
  stream?.getTracks().forEach((t) => t.stop())
  stream = null
  video.srcObject = null
}

export async function startCamera() {
  const before = get().stage
  set({ stage: "starting" })
  setStatus("Allow the camera to start", "loading")
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      video: {
        facingMode: "user",
        width: { ideal: 1280 },
        height: { ideal: 720 },
      },
      audio: false,
    })
    video.srcObject = stream
    await video.play()
  } catch (e) {
    releaseCamera()
    set({ stage: before })
    setStatus(cameraError(e), "error")
    return
  }
  resetClip()
  set({ stage: "live", mirrored: true })
  setStatus(liveStatus(), "ready")
  pump()
}

async function pump() {
  let lastVideoTime = -1
  while (get().stage === "live") {
    if (video.readyState >= 2 && video.currentTime !== lastVideoTime) {
      lastVideoTime = video.currentTime
      try {
        const res = await tracker.track(video)
        if (get().stage !== "live") return
        onLiveFrame(res)
      } catch (e) {
        console.error(e)
        stopCamera()
        setStatus(`Tracker error: ${message(e)}`, "error")
        return
      }
    }
    await nextFrame()
  }
}

const restStage = (): Stage => (get().drawn ? "held" : "empty")

function stopCamera() {
  releaseCamera()
  seg = idleSegment()
  set({ stage: restStage(), recording: null })
  setHands(null)
  setStatus("Stopped", "idle")
}

function onLiveFrame(res: Tracked) {
  const now = performance.now() / 1000
  fps = lastFrameT ? 0.9 * fps + 0.1 / Math.max(1e-3, now - lastFrameT) : 0
  lastFrameT = now
  drawOverlay(res)
  const fr = toFrame(res, now)
  setHands(fr)
  if (fr) {
    calibrator.add(res.pose!)
    buffer.push(fr)
    while (now - buffer[0].t > 6) buffer.shift()
  }
  const xScale = currentXScale()
  if (get().settings.mode === "auto") autoSegment(fr, now, xScale)
  else continuous(now, xScale)
  if (now - lastStatsT > 0.5) {
    lastStatsT = now
    const model = modelMs ? `${modelMs.toFixed(0)} ms` : "-"
    set({
      stats: `Tracker ${tracker.delegate} ${fps.toFixed(0)} fps · model ${model} · x-scale ${xScale.toFixed(2)}`,
    })
  }
}

function autoSegment(fr: Frame | null, now: number, xScale: number) {
  const hands = hasHands(fr)
  if (seg.state === "wait") {
    // hands stayed up past MAX_DUR: wait until they are lowered
    if (!hands) seg.state = "idle"
    return
  }
  if (seg.state === "idle") {
    seg.handRun = hands ? seg.handRun + 1 : 0
    if (seg.handRun < SEG.START_FRAMES) return
    const first = buffer[Math.max(0, buffer.length - SEG.START_FRAMES)].t
    seg = {
      state: "rec",
      handRun: 0,
      start: first - SEG.PRE_ROLL,
      lastHand: now,
    }
    clearPrediction("Watching your sign")
    return
  }

  if (hands) seg.lastHand = now
  const dur = now - seg.start
  set({ recording: `${dur.toFixed(1)} s` })
  liveGuess(now, xScale)
  const ended = now - seg.lastHand > SEG.END_GAP
  if (!ended && dur <= SEG.MAX_DUR) return

  const end = ended ? seg.lastHand + SEG.POST_ROLL : now
  const frames = buffer.filter((b) => b.t >= seg.start && b.t <= end)
  set({ recording: null })
  seg = { ...idleSegment(), state: ended ? "idle" : "wait" }
  if (end - (frames[0]?.t ?? end) < SEG.MIN_DUR || frames.length < 6) {
    clearPrediction("Too short, sign again")
    return
  }
  setStatus("Recognising", "loading")
  set({ message: "Recognising" })
  classifyFinal(frames, xScale, get().settings.tta, () => {
    if (get().stage === "live") setStatus(RAISE_HANDS, "ready")
  })
}

// quick guess on the sign so far, while it is still being recorded
function liveGuess(now: number, xScale: number) {
  if (inflight || now - lastGuess < LIVE_EVERY) return
  const { start } = seg
  const frames = buffer.filter((b) => b.t >= start)
  if (frames.length < 8) return
  lastGuess = now
  classify(frames, xScale, false, (p) => {
    // sign already ended, the final result wins
    if (seg.state !== "rec" || seg.start !== start) return
    showPrediction(
      p,
      "live",
      "Still guessing. Lower your hands for the final answer"
    )
  })
}

function continuous(now: number, xScale: number) {
  if (inflight || now - lastGuess < LIVE_EVERY) return
  const { window } = get().settings
  const frames = buffer.filter((b) => now - b.t <= window)
  const withHands = frames.filter(hasHands).length
  if (frames.length < 8 || withHands / frames.length < 0.3) {
    if (smooth) clearPrediction(WAITING)
    smooth = null
    return
  }
  lastGuess = now
  classify(frames, xScale, false, (p) => {
    if (get().settings.mode !== "continuous") return
    smooth = smooth ? smooth.map((v, i) => 0.5 * v + 0.5 * p[i]) : p
    showPrediction(smooth, "none")
  })
}

// ------------------------------------------------------------ uploaded video
export async function runUpload(file: File) {
  if (get().stage === "live") stopCamera()
  releaseVideoUrl()
  set({ stage: "analysing" })
  resetClip("Analysing video")
  try {
    await analyse(file)
  } catch (e) {
    clearPrediction("This video could not be analysed")
    setStatus(message(e), "error")
  }
  setHands(null)
  set({ stage: restStage() })
}

// step through the clip at 25 fps, closest to the training setup
async function analyse(file: File) {
  await new Promise<void>((ok, bad) => {
    video.onloadeddata = () => ok()
    video.onerror = () => bad(new Error("Cannot decode this video"))
    video.srcObject = null
    video.src = URL.createObjectURL(file)
  })
  if (!Number.isFinite(video.duration))
    throw new Error("Cannot read the length of this video")
  set({ mirrored: false })
  setStatus("Preparing the video", "loading")
  await tracker.reset()
  const frames: Frame[] = []
  const steps = Math.max(
    16,
    Math.min(120, Math.round(video.duration * UPLOAD_FPS))
  )
  for (let i = 0; i < steps; i++) {
    await new Promise<void>((ok) => {
      video.onseeked = () => ok()
      video.currentTime = ((i + 0.5) * video.duration) / steps
    })
    const pct = Math.round(((i + 1) / steps) * 100)
    setStatus(`Tracking video, ${pct}%`, "loading")
    const res = await tracker.track(video)
    drawOverlay(res)
    const fr = toFrame(res, 0)
    if (fr) {
      calibrator.add(res.pose!)
      frames.push(fr)
      setHands(fr)
    }
    // no TTA here, so the live guess stays quick
    if (frames.length >= 8 && !inflight)
      classify(frames.slice(), currentXScale(), false, (p) =>
        showPrediction(p, "live", `Still guessing, ${pct}% of the video seen`)
      )
  }
  if (frames.length < 6) {
    clipId++
    pending.clear()
    setStatus("No person found in this video", "error")
    clearPrediction("No person found")
    return
  }
  setStatus("Recognising", "loading")
  await classifyFinal(frames, currentXScale(), true, () =>
    setStatus(`Video: ${frames.length} frames tracked`, "ready")
  )
}

function releaseVideoUrl() {
  if (video.src.startsWith("blob:")) URL.revokeObjectURL(video.src)
}

// ------------------------------------------------------------ results
function showPrediction(p: Float32Array, phase: State["phase"], note?: string) {
  const top = [...p.keys()]
    .sort((a, b) => p[b] - p[a])
    .slice(0, 5)
    .map((index) => ({ index, p: p[index] }))
  const best = top[0].p
  const sure = best >= MIN_CONF
  const confidence = sure
    ? `${percent(best)} confident`
    : `Not sure (${percent(best)}), try again`
  set({ prediction: { top, sure }, phase, message: note ?? confidence })
}

// a final answer goes into the history and is checked against the practice word
function commit() {
  const { prediction, history, target } = get()
  if (!prediction) return
  const { top, sure } = prediction
  if (sure)
    set({
      history: [{ ...top[0], key: nextId }, ...history].slice(0, MAX_HISTORY),
    })
  if (target !== null) judge(target, top)
}

function judge(target: number, top: Guess[]) {
  const { score, words } = get()
  const rank = top.findIndex((g) => g.index === target)
  const kind = rank === 0 ? "hit" : rank > 0 ? "near" : "miss"
  const text = {
    hit: "সঠিক। Correct, the model recognised it",
    near: `Close, it was number ${rank + 1} in the top 5`,
    miss: `Not this time, it saw “${words[top[0].index].bn}”`,
  }[kind]
  set({
    verdict: { kind, text },
    score: {
      hit: score.hit + +(kind === "hit"),
      near: score.near + +(kind === "near"),
      tries: score.tries + 1,
    },
  })
}

function clearPrediction(msg: string) {
  set({ prediction: null, phase: "none", message: msg })
}

function resetClip(msg = WAITING) {
  buffer = []
  calibrator.reset()
  smooth = null
  seg = idleSegment()
  lastFrameT = 0
  clipId++
  pending = new Map() // drop results still in flight from the previous clip
  set({ recording: null })
  clearPrediction(msg)
}

function drawOverlay(res: Tracked) {
  const W = video.videoWidth
  const H = video.videoHeight
  if (!W || !H) return
  if (canvas.width !== W || canvas.height !== H) {
    canvas.width = W
    canvas.height = H
  }
  ctx.drawImage(video, 0, 0, W, H)
  set({ drawn: true })
  const lw = Math.max(2, W / 320)
  const part = (pts: Points | undefined, pairs: number[][], color: string) => {
    if (!pts) return
    const xy = pts.map((p): [number, number] => [p.x * W, p.y * H])
    strokeLines(ctx, xy, pairs, color, lw)
    fillDots(ctx, xy, color, lw * 1.1)
  }
  part(res.pose?.slice(0, 25), POSE_LINES, COLORS.body)
  part(res.left, HAND_LINES, COLORS.left)
  part(res.right, HAND_LINES, COLORS.right)
}

// ------------------------------------------------------------ actions for the UI

// Stop a running camera; a second press clears the stage.
export function stopOrClear() {
  if (get().stage === "live") return stopCamera()
  releaseVideoUrl()
  video.onerror = null
  video.pause()
  video.removeAttribute("src")
  video.srcObject = null
  video.load()
  ctx.clearRect(0, 0, canvas.width, canvas.height)
  setHands(null)
  resetClip()
  set({ stage: "empty", drawn: false })
  setStatus("Ready", "ready")
}

export function updateSettings(patch: Partial<Settings>) {
  set({ settings: { ...get().settings, ...patch } })
  if (!patch.mode) return
  smooth = null
  seg = idleSegment()
  set({ recording: null })
  if (get().stage === "live") setStatus(liveStatus(), "ready")
}

export const setTarget = (target: number | null) =>
  set({ target, verdict: null })

// a random word from the current vocabulary filter
export function randomTarget() {
  const { words, topic, query, target } = get()
  const found = filterWords(words, topic, query)
  const pool = (found.length ? found : words.map((_, i) => i)).filter(
    (i, _, all) => all.length === 1 || i !== target
  )
  setTarget(pool[Math.floor(Math.random() * pool.length)])
}

export const clearHistory = () => set({ history: [] })
export const setFilter = (patch: { topic?: string; query?: string }) =>
  set(patch)
