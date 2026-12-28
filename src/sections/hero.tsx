import { ArrowRightIcon, PauseIcon, PlayIcon, VideoIcon } from "lucide-react"
import { useCallback, useRef, useState } from "react"

import { HandLegend } from "@/components/hand-legend"
import { SignCanvas } from "@/components/sign-canvas"
import { Button } from "@/components/ui/button"
import { store } from "@/engine/recognizer"
import { practise } from "@/lib/practise"
import { useStore } from "@/lib/store"
import { cn } from "@/lib/utils"

// words whose signs use both hands and move clearly
const SHOWCASE = [347, 205, 297, 24, 335, 115]
const LOOPS_PER_WORD = 2
const FOCUS =
  "focus-visible:border-board-ink focus-visible:ring-board-ink/40 outline-none focus-visible:ring-3"

const ON_BOARD = cn(
  "hover:bg-board-ink/10 hover:text-board-ink dark:hover:bg-board-ink/10",
  FOCUS
)

const reducedMotion = () =>
  matchMedia("(prefers-reduced-motion: reduce)").matches

export function Hero() {
  const words = useStore(store, (s) => s.words)
  const [slot, setSlot] = useState(0)
  const [playing, setPlaying] = useState(() => !reducedMotion())
  const loops = useRef(0)
  const index = SHOWCASE[slot]

  const show = useCallback((next: number) => {
    loops.current = 0
    setSlot(next % SHOWCASE.length)
  }, [])
  const onLoop = useCallback(() => {
    loops.current += 1
    if (loops.current >= LOOPS_PER_WORD) show(slot + 1)
  }, [show, slot])

  return (
    <section id="top" className="scroll-mt-16 px-2 md:px-4">
      <div className="mx-auto max-w-[1600px] overflow-hidden rounded-2xl bg-board text-board-ink">
        <div className="wrap grid lg:min-h-[min(calc(100svh-6rem),46rem)] lg:grid-cols-[minmax(0,6fr)_minmax(0,6fr)_auto]">
          <div className="relative z-10 flex flex-col justify-center pt-12 pb-4 lg:py-14">
            <h1 className="text-[2.75rem] leading-[1.05] font-semibold tracking-[-0.02em] text-balance sm:text-6xl xl:text-7xl">
              Sign a word in Bangla. Your browser reads it
            </h1>
            <p className="mt-6 max-w-[32rem] text-lg leading-7 text-pretty text-board-dim">
              ChinhoLT recognises 401 Bangla Sign Language words live from your
              camera. Nothing to install, and your video never leaves your
              device.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button
                asChild
                className={cn(
                  "h-12 bg-board-ink px-5 text-base text-board hover:bg-board-ink/85 dark:bg-mark dark:text-mark-foreground dark:hover:bg-mark/85",
                  FOCUS
                )}
              >
                <a href="#demo">
                  <VideoIcon />
                  Start signing
                </a>
              </Button>
              <Button
                asChild
                variant="ghost"
                className={cn(
                  ON_BOARD,
                  "h-12 border-board-ink/30 px-5 text-base"
                )}
              >
                <a href="#vocab">See all 401 words</a>
              </Button>
            </div>
          </div>

          <div className="relative h-80 sm:h-[26rem] lg:h-auto">
            <SignCanvas
              index={index}
              playing={playing}
              onLoop={onLoop}
              span={3.2}
              shoulders={0.4}
              label={`Animated figure signing ${words[index].en || words[index].id}`}
              className="absolute inset-0 size-full lg:-inset-x-32 lg:w-[calc(100%+16rem)]"
            />
          </div>

          <div className="relative flex flex-col justify-center gap-4 pt-4 pb-6 lg:w-56 lg:py-14">
            <ul
              aria-label="Example signs"
              className="grid grid-cols-3 gap-1 lg:grid-cols-1"
            >
              {SHOWCASE.map((word, i) => (
                <li key={word}>
                  <button
                    type="button"
                    aria-pressed={i === slot}
                    onClick={() => show(i)}
                    className={cn(
                      "flex w-full flex-col rounded-lg px-3 py-2 text-left transition-colors lg:flex-row lg:items-baseline lg:justify-between lg:gap-3",
                      i === slot
                        ? "bg-board-ink text-board dark:bg-mark dark:text-mark-foreground"
                        : "hover:bg-board-ink/10",
                      FOCUS
                    )}
                  >
                    <span
                      lang="bn"
                      className="text-xl leading-snug font-semibold"
                    >
                      {words[word].bn}
                    </span>
                    <span
                      className={cn(
                        "truncate text-sm",
                        i !== slot && "text-board-dim"
                      )}
                    >
                      {words[word].en}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
            <div className="flex items-center gap-2 lg:px-1">
              <Button
                variant="ghost"
                size="icon-lg"
                onClick={() => setPlaying(!playing)}
                aria-label={
                  playing ? "Pause the animation" : "Play the animation"
                }
                className={cn(ON_BOARD, "border-board-ink/30")}
              >
                {playing ? <PauseIcon /> : <PlayIcon />}
              </Button>
              <Button
                variant="ghost"
                size="lg"
                onClick={() => practise(index)}
                className={ON_BOARD}
              >
                Practise this
                <ArrowRightIcon />
              </Button>
            </div>
            <HandLegend className="text-board-dim lg:px-1" />
          </div>
        </div>
      </div>
    </section>
  )
}
