import { cn } from "@/lib/utils"

const HANDS = [
  ["Left hand", "bg-sign-left"],
  ["Right hand", "bg-sign-right"],
]

export function HandLegend({ className }: { className?: string }) {
  return (
    <p className={cn("flex flex-wrap gap-x-4 gap-y-1 text-sm", className)}>
      {HANDS.map(([name, color]) => (
        <span key={name} className="inline-flex items-center gap-1.5">
          <span className={cn("size-2 rounded-full", color)} />
          {name}
        </span>
      ))}
    </p>
  )
}
