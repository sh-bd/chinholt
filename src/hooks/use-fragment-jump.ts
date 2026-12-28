import { useEffect } from "react"

import { store } from "@/engine/recognizer"
import { useStore } from "@/lib/store"

const INPUTS = ["wheel", "touchstart", "pointerdown", "keydown"]

let touched = false
const touch = () => {
  touched = true
}
for (const type of INPUTS)
  addEventListener(type, touch, { once: true, passive: true })

function jump() {
  if (touched) return
  document
    .getElementById(location.hash.slice(1))
    ?.scrollIntoView({ behavior: "instant" })
}

// Opens the page at its #fragment, again when the words and the font change the layout.
export function useFragmentJump() {
  const words = useStore(store, (s) => s.words)
  useEffect(() => {
    jump()
    document.fonts.ready.then(jump)
  }, [words])
}
