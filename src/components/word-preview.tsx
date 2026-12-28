import { ChevronLeftIcon, ChevronRightIcon, VideoIcon } from "lucide-react"

import { HandLegend } from "@/components/hand-legend"
import { ReferenceSign } from "@/components/reference-sign"
import { Button } from "@/components/ui/button"
import { store } from "@/engine/recognizer"
import { glossWithId } from "@/engine/words"
import { useStore } from "@/lib/store"

interface WordPreviewProps {
  index: number
  onStep: (by: 1 | -1) => void
  onPractise: () => void
}

export function WordPreview({ index, onStep, onPractise }: WordPreviewProps) {
  const word = useStore(store, (s) => s.words[index])
  return (
    <div>
      <ReferenceSign index={index} className="aspect-square" />
      <div className="mt-4 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p
            lang="bn"
            className="text-3xl leading-tight font-semibold break-words"
          >
            {word.bn}
          </p>
          <p className="text-muted-foreground">{glossWithId(word)}</p>
        </div>
        <div className="flex shrink-0 gap-1">
          <Button
            variant="outline"
            size="icon-lg"
            aria-label="Previous word"
            onClick={() => onStep(-1)}
          >
            <ChevronLeftIcon />
          </Button>
          <Button
            variant="outline"
            size="icon-lg"
            aria-label="Next word"
            onClick={() => onStep(1)}
          >
            <ChevronRightIcon />
          </Button>
        </div>
      </div>
      <HandLegend className="mt-3 text-muted-foreground" />
      <Button className="mt-4 h-11 w-full text-base" onClick={onPractise}>
        <VideoIcon />
        Practise with the camera
      </Button>
    </div>
  )
}
