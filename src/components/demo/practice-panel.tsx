import { ShuffleIcon } from "lucide-react"

import { HandLegend } from "@/components/hand-legend"
import { ReferenceSign } from "@/components/reference-sign"
import { Button } from "@/components/ui/button"
import { randomTarget, store, type Verdict } from "@/engine/recognizer"
import { glossWithId } from "@/engine/words"
import { useMirror } from "@/lib/mirror"
import { useStore } from "@/lib/store"
import { cn } from "@/lib/utils"

const VERDICT_COLOR: Record<Verdict["kind"], string> = {
  hit: "text-hit",
  near: "text-near",
  miss: "text-destructive",
}

export function PracticePanel() {
  const word = useStore(store, (s) =>
    s.target === null ? null : s.words[s.target]
  )
  const target = useStore(store, (s) => s.target)
  const verdict = useStore(store, (s) => s.verdict)
  const score = useStore(store, (s) => s.score)
  const mirror = useMirror()
  if (!word || target === null) return null
  return (
    <div className="grid h-full grid-cols-[8.5rem_minmax(0,1fr)] content-start gap-x-4 gap-y-3 lg:grid-cols-1">
      <ReferenceSign
        index={target}
        className="aspect-square lg:order-2 lg:aspect-[5/4]"
      />
      <div className="min-w-0 lg:order-1">
        <p
          lang="bn"
          className="text-2xl leading-tight font-semibold break-words sm:text-4xl"
        >
          {word.bn}
        </p>
        <p className="text-muted-foreground">{glossWithId(word)}</p>
        <Button
          variant="secondary"
          onClick={randomTarget}
          className="mt-3 lg:hidden"
        >
          <ShuffleIcon />
          Another word
        </Button>
      </div>
      <div className="order-3 col-span-full">
        <HandLegend className="text-muted-foreground" />
        <p className="mt-1 text-sm text-pretty text-muted-foreground max-lg:hidden">
          {mirror
            ? "Mirror view, copy it like your reflection."
            : "They are facing you, their right hand is on your left."}{" "}
          Either hand works.
        </p>
        <p
          role="status"
          className={cn(
            "mt-3 text-lg leading-snug font-medium text-pretty",
            verdict && VERDICT_COLOR[verdict.kind]
          )}
        >
          {verdict?.text ?? "Sign it now, then lower your hands"}
        </p>
        <div className="mt-3 flex items-center justify-between gap-3 lg:min-h-8">
          <Button
            variant="secondary"
            onClick={randomTarget}
            className="max-lg:hidden"
          >
            <ShuffleIcon />
            Another word
          </Button>
          {score.tries > 0 && (
            <p className="text-sm text-muted-foreground tabular-nums">
              {score.hit} correct · {score.near} close · {score.tries}{" "}
              {score.tries === 1 ? "try" : "tries"}
            </p>
          )}
        </div>
      </div>
    </div>
  )
}
