import { PhaseBadge } from "@/components/phase-badge"
import { Button } from "@/components/ui/button"
import { clearHistory, store, type Guess, type Mode } from "@/engine/recognizer"
import { gloss } from "@/engine/words"
import { practise } from "@/lib/practise"
import { useStore } from "@/lib/store"
import { cn, percent } from "@/lib/utils"

const HOW_TO: Record<Mode, string[]> = {
  auto: [
    "Start the camera and sit back, so your head, shoulders and hands are in view",
    "Raise your hands and sign one word",
    "Lower your hands, the answer appears when they leave the frame",
  ],
  continuous: [
    "Start the camera and sit back, so your head, shoulders and hands are in view",
    "Keep signing. The last couple of seconds are read four times a second",
    "Expect it to jump more than one sign at a time, the model learned whole, separate signs",
  ],
}

function HowTo() {
  const mode = useStore(store, (s) => s.settings.mode)
  return (
    <ol className="mt-5 grid gap-4">
      {HOW_TO[mode].map((step, i) => (
        <li key={step} className="flex gap-3">
          <span className="grid size-7 shrink-0 place-items-center rounded-full bg-mark text-sm font-semibold text-mark-foreground">
            {i + 1}
          </span>
          <span className="pt-0.5 text-pretty text-muted-foreground">
            {step}
          </span>
        </li>
      ))}
    </ol>
  )
}

function GuessRow({ guess, first }: { guess: Guess; first: boolean }) {
  const word = useStore(store, (s) => s.words[guess.index])
  return (
    <li>
      <div className="flex items-baseline gap-2">
        <span lang="bn" className="shrink-0 font-semibold">
          {word.bn}
        </span>
        <span className="truncate text-sm text-muted-foreground">
          {word.en}
        </span>
        <span className="ml-auto text-sm tabular-nums">{percent(guess.p)}</span>
      </div>
      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-muted">
        <div
          className={cn(
            "size-full origin-left rounded-full",
            first ? "bg-foreground" : "bg-foreground/40"
          )}
          style={{ transform: `scaleX(${guess.p})` }}
        />
      </div>
    </li>
  )
}

function Answer() {
  const words = useStore(store, (s) => s.words)
  const prediction = useStore(store, (s) => s.prediction)
  const phase = useStore(store, (s) => s.phase)
  const message = useStore(store, (s) => s.message)
  if (!prediction)
    return (
      <>
        <p className="text-2xl font-medium">{message}</p>
        <HowTo />
      </>
    )
  const best = words[prediction.top[0].index]
  const settled = phase !== "live" && prediction.sure
  return (
    <>
      <div className="flex min-h-6 items-center justify-between gap-3 text-sm text-muted-foreground">
        {best.id}
        <PhaseBadge phase={phase} />
      </div>
      <p
        lang="bn"
        className={cn(
          "mt-1 text-5xl leading-tight font-semibold break-words",
          !settled && "text-muted-foreground"
        )}
      >
        {best.bn}
      </p>
      <p>{gloss(best)}</p>
      <p className="mt-1 min-h-10 text-sm text-muted-foreground tabular-nums">
        {message}
      </p>
      <ol
        aria-label="Top five words"
        className={cn("mt-3 grid gap-3", phase === "live" && "opacity-60")}
      >
        {prediction.top.map((guess, i) => (
          <GuessRow key={i} guess={guess} first={i === 0} />
        ))}
      </ol>
    </>
  )
}

function History() {
  const words = useStore(store, (s) => s.words)
  const history = useStore(store, (s) => s.history)
  if (history.length === 0) return null
  return (
    <div className="mt-auto border-t pt-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm text-muted-foreground">Recognised so far</h3>
        <Button variant="ghost" size="sm" onClick={clearHistory}>
          Clear list
        </Button>
      </div>
      <ul className="mt-2 flex flex-wrap gap-2">
        {history.map(({ index, p, key }) => (
          <li key={key}>
            <Button
              variant="secondary"
              lang="bn"
              className="text-base"
              title={`${words[index].en} · ${percent(p)}`}
              onClick={() => practise(index)}
            >
              {words[index].bn}
            </Button>
          </li>
        ))}
      </ul>
    </div>
  )
}

export function ResultPanel() {
  return (
    <div className="flex h-full flex-col gap-5">
      <div>
        <Answer />
      </div>
      <History />
    </div>
  )
}
