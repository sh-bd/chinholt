// Reference sign animations: one stick-figure clip per word, no video.
import { T } from "./clip"
import { fillDots, HAND_LINES, strokeLines, type Point } from "./figure"
import { NCLS } from "./words"

const V = 57
const MISSING = 65535
const RANGE = 4
const ASPECT = 4 / 3 // dataset video width / height, y is stored in units of x
export const LOOP = 2.2
export const HOLD = 0.6
const TRAIL_STEP = 0.25

// pose points: 0 nose, 1-2 eyes, 3-4 ears, 5-6 mouth, 7-8 shoulders, 9-10 elbows, 11-12 wrists, 13-14 hips
const HANDS = [
  { at: 15, arm: 7, side: "left" as const },
  { at: 36, arm: 8, side: "right" as const },
]

export interface SignColors {
  torso: string
  arm: string
  left: string
  right: string
  label: string
}

export function signColors(el: Element): SignColors {
  const css = getComputedStyle(el)
  const read = (name: string) => css.getPropertyValue(`--sign-${name}`)
  return {
    torso: read("torso"),
    arm: read("arm"),
    left: read("left"),
    right: read("right"),
    label: css.getPropertyValue("--board-dim"),
  }
}
const INDEX_TIP = 8

// signs.bin: uint16 [401][16][57][2], from the Kaggle script chinholt-sign-animations-export
let data: Uint16Array | null = null
let loading: Promise<void> | null = null

export function loadSigns() {
  loading ??= fetch(new URL("signs/signs.bin", document.baseURI))
    .then((r) => {
      if (!r.ok) throw new Error(`signs ${r.status}`)
      return r.arrayBuffer()
    })
    .then((b) => {
      if (b.byteLength !== NCLS * T * V * 4)
        throw new Error("signs.bin has the wrong size")
      data = new Uint16Array(b)
    })
    .catch((e) => {
      loading = null
      throw e
    })
  return loading
}

// point v of class c at fractional frame f, in shoulder widths, or null when not tracked
function point(d: Uint16Array, c: number, f: number, v: number): Point {
  const a = Math.floor(f)
  const b = Math.min(T - 1, a + 1)
  const w = f - a
  let ia = ((c * T + a) * V + v) * 2
  let ib = ((c * T + b) * V + v) * 2
  if (d[ia] === MISSING) ia = ib
  if (d[ib] === MISSING) ib = ia
  if (d[ia] === MISSING) return null
  const at = (o: number) => {
    const p = d[ia + o]
    return ((p + (d[ib + o] - p) * w) / 65534) * 2 * RANGE - RANGE
  }
  return [at(0), at(1) / ASPECT]
}

export interface FigureView {
  cx: number // shoulder centre on the canvas
  cy: number
  scale: number // pixels per shoulder width
  mirror: boolean
  colors: SignColors
  trail?: boolean
}

// eyes, nose and mouth, all points that the model reads
function drawFace(
  ctx: CanvasRenderingContext2D,
  pts: Point[],
  scale: number,
  colors: SignColors
) {
  fillDots(ctx, pts.slice(0, 3), colors.label, Math.max(1, scale * 0.022))
  strokeLines(ctx, pts, [[5, 6]], colors.label, Math.max(1, scale * 0.026))
}

// The body is a quiet silhouette, so the hands carry the sign.
function drawBody(
  ctx: CanvasRenderingContext2D,
  pts: Point[],
  scale: number,
  colors: SignColors
) {
  const [nose, earL, earR] = [pts[0], pts[3], pts[4]]
  const [shL, shR, hipL, hipR] = [pts[7], pts[8], pts[13], pts[14]]
  ctx.lineCap = ctx.lineJoin = "round"
  ctx.fillStyle = ctx.strokeStyle = colors.torso
  if (shL && shR) {
    ctx.lineWidth = scale * 0.24
    ctx.beginPath()
    for (const p of [shL, shR, hipR, hipL]) if (p) ctx.lineTo(p[0], p[1])
    ctx.closePath()
    ctx.fill()
    ctx.stroke()
    if (nose) {
      ctx.beginPath()
      ctx.moveTo(nose[0], nose[1])
      ctx.lineTo((shL[0] + shR[0]) / 2, (shL[1] + shR[1]) / 2)
      ctx.stroke()
    }
  }
  if (nose && earL && earR) {
    const r = Math.max(scale * 0.2, Math.abs(earL[0] - earR[0]) * 0.66)
    ctx.beginPath()
    ctx.ellipse(nose[0], nose[1] - r * 0.2, r, r * 1.22, 0, 0, 2 * Math.PI)
    ctx.fill()
    drawFace(ctx, pts, scale, colors)
  }
  for (const { at, arm } of HANDS) {
    const [shoulder, elbow] = [pts[arm], pts[arm + 2]]
    if (!shoulder || !elbow) continue
    // the hand's own wrist is more exact than the body's
    const wrist = pts[at] ?? pts[arm + 4]
    ctx.strokeStyle = colors.arm
    ctx.lineWidth = scale * 0.17
    ctx.beginPath()
    for (const p of [shoulder, elbow, wrist]) if (p) ctx.lineTo(p[0], p[1])
    ctx.stroke()
  }
}

export function drawSign(
  ctx: CanvasRenderingContext2D,
  c: number,
  f: number,
  { cx, cy, scale, mirror, colors, trail }: FigureView
) {
  const d = data
  if (!d) return
  const px = (v: number, g = f): Point => {
    const p = point(d, c, g, v)
    return p && [cx + (mirror ? -p[0] : p[0]) * scale, cy + p[1] * scale]
  }
  const pts = Array.from({ length: V }, (_, v) => px(v))
  drawBody(ctx, pts, scale, colors)

  for (const { at, side } of trail ? HANDS : []) {
    ctx.strokeStyle = colors[side]
    ctx.lineWidth = scale * 0.02
    ctx.lineCap = "butt"
    let prev = px(at + INDEX_TIP, 0)
    for (let g = TRAIL_STEP; g <= f; g += TRAIL_STEP) {
      const next = px(at + INDEX_TIP, g)
      if (prev && next) {
        ctx.globalAlpha = 0.15 + 0.65 * (g / Math.max(f, 1))
        ctx.beginPath()
        ctx.moveTo(prev[0], prev[1])
        ctx.lineTo(next[0], next[1])
        ctx.stroke()
      }
      prev = next
    }
    ctx.globalAlpha = 1
  }

  for (const { at, side } of HANDS) {
    const hand = pts.slice(at, at + 21)
    if (!hand[0]) continue
    strokeLines(
      ctx,
      hand,
      HAND_LINES,
      colors[side],
      Math.max(1.25, scale * 0.024)
    )
    fillDots(ctx, hand, colors[side], Math.max(1, scale * 0.021))
  }
}
