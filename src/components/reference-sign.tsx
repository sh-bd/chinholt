import { FlipHorizontalIcon } from "lucide-react"

import { SignCanvas } from "@/components/sign-canvas"
import { Button } from "@/components/ui/button"
import { store } from "@/engine/recognizer"
import { flipMirror, useMirror } from "@/lib/mirror"
import { useStore } from "@/lib/store"
import { cn } from "@/lib/utils"

interface ReferenceSignProps {
  index: number
  className?: string
}

// The looping sign of one word on the board, with a mirror switch.
export function ReferenceSign({ index, className }: ReferenceSignProps) {
  const word = useStore(store, (s) => s.words[index])
  const leftHanded = useStore(store, (s) => s.settings.leftHanded)
  const mirror = useMirror()
  return (
    <div
      className={cn("relative overflow-hidden rounded-lg bg-board", className)}
    >
      <SignCanvas
        index={index}
        mirror={mirror !== leftHanded}
        label={`How to sign ${word.en || word.id}`}
        className="absolute inset-0 size-full"
      />
      <Button
        variant="ghost"
        size="icon"
        onClick={flipMirror}
        aria-pressed={mirror}
        aria-label="Mirror view"
        title={
          mirror
            ? "Mirror view: copy it like your reflection"
            : "Facing view: their right hand is on your left"
        }
        className="absolute top-2 right-2 bg-board text-board-ink hover:bg-board hover:text-board-dim"
      >
        <FlipHorizontalIcon />
      </Button>
    </div>
  )
}
