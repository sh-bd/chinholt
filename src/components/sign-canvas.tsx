import { useCallback, useEffect, useRef, useState } from "react"

import { T } from "@/engine/clip"
import {
  drawSign,
  HOLD,
  loadSigns,
  LOOP,
  signColors,
  type SignColors,
} from "@/engine/signs"
import { cn } from "@/lib/utils"

type Paint = (
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  colors: SignColors,
  dt: number
) => void

interface FittedCanvasProps {
  paint: Paint
  playing?: boolean
  label: string
  className?: string
}

// A canvas that follows its CSS size and only animates while it is on screen.
function FittedCanvas({ paint, playing, label, className }: FittedCanvasProps) {
  const ref = useRef<HTMLCanvasElement>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    const canvas = ref.current!
    const ctx = canvas.getContext("2d")!
    let raf = 0
    let last = 0
    let alive = true
    let visible = false

    const render = (dt: number) => {
      const dpr = Math.min(2, window.devicePixelRatio || 1)
      const { clientWidth: w, clientHeight: h } = canvas
      const [W, H] = [Math.round(w * dpr), Math.round(h * dpr)]
      if (canvas.width !== W || canvas.height !== H) {
        canvas.width = W
        canvas.height = H
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, w, h)
      paint(ctx, w, h, signColors(canvas), dt)
    }
    const tick = (now: number) => {
      render(last ? Math.min(0.1, (now - last) / 1000) : 0)
      last = now
      raf = requestAnimationFrame(tick)
    }
    const update = () => {
      cancelAnimationFrame(raf)
      last = 0
      if (!alive || !visible) return
      if (playing) raf = requestAnimationFrame(tick)
      else render(0)
    }

    const resize = new ResizeObserver(update)
    // the margin leaves out a canvas that only touches the edge of the screen
    const onScreen = new IntersectionObserver(
      (entries) => {
        visible = entries.at(-1)!.isIntersecting
        update()
      },
      { rootMargin: "-2px" }
    )
    const theme = new MutationObserver(update)
    theme.observe(document.documentElement, { attributeFilter: ["class"] })
    loadSigns()
      .then(() => {
        if (!alive) return
        setFailed(false)
        resize.observe(canvas)
        onScreen.observe(canvas)
      })
      .catch(() => alive && setFailed(true))
    return () => {
      alive = false
      cancelAnimationFrame(raf)
      resize.disconnect()
      onScreen.disconnect()
      theme.disconnect()
    }
  }, [paint, playing])

  return (
    <>
      <canvas
        ref={ref}
        role="img"
        aria-label={label}
        hidden={failed}
        className={cn("block", className)}
      />
      {failed && (
        <p className="grid h-full place-items-center p-4 text-center text-sm text-board-dim">
          The sign animation could not be loaded
        </p>
      )}
    </>
  )
}

interface SignCanvasProps {
  index: number
  label: string
  mirror?: boolean
  playing?: boolean
  // shoulder widths across the shorter side
  span?: number
  // height of the shoulders, as a fraction of the canvas
  shoulders?: number
  onLoop?: () => void
  className?: string
}

// The looping reference sign for one word, with a trace of the index fingertips.
export function SignCanvas({
  index,
  label,
  mirror = false,
  playing = true,
  span = 3.3,
  shoulders = 0.42,
  onLoop,
  className,
}: SignCanvasProps) {
  const elapsed = useRef(playing ? 0 : LOOP / 2)
  const latest = useRef({ onLoop })
  useEffect(() => {
    latest.current = { onLoop }
  })
  useEffect(() => {
    elapsed.current = playing ? 0 : LOOP / 2
    // restart only for a new word, pausing keeps the current frame
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index])

  const paint = useCallback<Paint>(
    (ctx, w, h, colors, dt) => {
      elapsed.current += dt
      if (elapsed.current >= LOOP + HOLD) {
        elapsed.current = 0
        latest.current.onLoop?.()
      }
      const f = Math.min(1, elapsed.current / LOOP) * (T - 1)
      drawSign(ctx, index, f, {
        cx: w / 2,
        cy: h * shoulders,
        scale: Math.min(w, h) / span,
        mirror,
        colors,
        trail: true,
      })
    },
    [index, mirror, span, shoulders]
  )

  return (
    <FittedCanvas
      paint={paint}
      playing={playing}
      label={label}
      className={className}
    />
  )
}

// All 16 frames the model receives for one sign.
export function SignFrames({
  index,
  label,
  className,
}: Pick<SignCanvasProps, "index" | "label" | "className">) {
  const paint = useCallback<Paint>(
    (ctx, w, h, colors) => {
      const cols = w > h * 2 ? 8 : 4
      const cell = w / cols
      const row = h / (T / cols)
      ctx.font = "500 12px 'Anek Bangla Variable', sans-serif"
      for (let f = 0; f < T; f++) {
        const x = (f % cols) * cell
        const y = Math.floor(f / cols) * row
        ctx.save()
        ctx.beginPath()
        ctx.rect(x, y, cell, row)
        ctx.clip()
        drawSign(ctx, index, f, {
          cx: x + cell / 2,
          cy: y + row * 0.46,
          scale: Math.min(cell, row) / 2.9,
          mirror: false,
          colors,
        })
        ctx.fillStyle = colors.label
        ctx.fillText(String(f + 1), x + 10, y + 20)
        ctx.restore()
      }
    },
    [index]
  )
  return <FittedCanvas paint={paint} label={label} className={className} />
}
