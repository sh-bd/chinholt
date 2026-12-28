import { useState } from "react"

import { writeStored } from "@/lib/storage"

// index.html sets the class before the first paint
export function useTheme() {
  const root = document.documentElement
  const [dark, setDark] = useState(() => root.classList.contains("dark"))
  const toggle = () => {
    root.classList.toggle("dark", !dark)
    writeStored("theme", dark ? "light" : "dark")
    setDark(!dark)
  }
  return { dark, toggle }
}
