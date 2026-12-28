// Bones and drawing shared by the camera overlay and the sign animations.

// for the camera picture, the signs use the CSS theme
export const COLORS = {
  body: "rgba(244, 243, 247, 0.7)",
  left: "#ff7a6b",
  right: "#7fa2ff",
}

// null when the point was not tracked
export type Point = [x: number, y: number] | null

const finger = (k: number) => [
  [k, k + 1],
  [k + 1, k + 2],
  [k + 2, k + 3],
]
export const HAND_LINES = [
  [0, 1],
  [0, 5],
  [5, 9],
  [9, 13],
  [13, 17],
  [0, 17],
  ...[1, 5, 9, 13, 17].flatMap(finger),
]

export function strokeLines(
  ctx: CanvasRenderingContext2D,
  pts: Point[],
  pairs: number[][],
  color: string,
  width: number
) {
  ctx.strokeStyle = color
  ctx.lineWidth = width
  ctx.lineCap = ctx.lineJoin = "round"
  ctx.beginPath()
  for (const [a, b] of pairs) {
    const p = pts[a]
    const q = pts[b]
    if (!p || !q) continue
    ctx.moveTo(p[0], p[1])
    ctx.lineTo(q[0], q[1])
  }
  ctx.stroke()
}

export function fillDots(
  ctx: CanvasRenderingContext2D,
  pts: Point[],
  color: string,
  radius: number
) {
  ctx.fillStyle = color
  for (const p of pts) {
    if (!p) continue
    ctx.beginPath()
    ctx.arc(p[0], p[1], radius, 0, 2 * Math.PI)
    ctx.fill()
  }
}
