import { StrictMode } from "react"
import { createRoot } from "react-dom/client"

import "./index.css"
import App from "./App.tsx"
import { startEngine } from "@/engine/recognizer"

console.log(
  "%cChinhoLT%c  Bangla Sign Language recognition\nModel and website built from scratch by Md. Shamimul Haque",
  "font:700 20px sans-serif;color:#e0a000",
  "font:14px sans-serif"
)

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>
)
startEngine()
