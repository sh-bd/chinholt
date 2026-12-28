import { Badge } from "@/components/ui/badge"
import type { State } from "@/engine/recognizer"

export function PhaseBadge({ phase }: { phase: State["phase"] }) {
  if (phase === "none") return null
  return phase === "live" ? (
    <Badge
      variant="outline"
      className="border-dashed border-current/50 text-current"
    >
      Still guessing
    </Badge>
  ) : (
    <Badge className="bg-mark text-mark-foreground">Final answer</Badge>
  )
}
