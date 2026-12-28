import { readStored, writeStored } from "@/lib/storage"
import { createStore, useStore } from "@/lib/store"

// mirror view unless the visitor switched it off
const store = createStore({
  mirror: readStored("signMirror") !== "0",
})

export const useMirror = () => useStore(store, (s) => s.mirror)

export function flipMirror() {
  const mirror = !store.get().mirror
  writeStored("signMirror", mirror ? "1" : "0")
  store.set({ mirror })
}
