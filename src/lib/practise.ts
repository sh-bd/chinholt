import { randomTarget, setTarget } from "@/engine/recognizer"

export const DEMO_ID = "demo"

// open the practice view for one word, or for a random one
export function practise(index?: number) {
  if (index === undefined) randomTarget()
  else setTarget(index)
  document.getElementById(DEMO_ID)?.scrollIntoView({ block: "start" })
}
