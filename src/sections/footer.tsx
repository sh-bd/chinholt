import type { ReactNode } from "react"

function Ext({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="text-foreground underline decoration-foreground/30 underline-offset-4 hover:decoration-foreground"
    >
      {children}
    </a>
  )
}

export function Footer() {
  return (
    <footer className="mt-20 border-t">
      <div className="wrap flex flex-wrap justify-between gap-x-10 gap-y-2 py-8 text-sm text-muted-foreground">
        <p>
          © 2026 · Built by{" "}
          <Ext href="https://www.linkedin.com/in/sh4mim/">
            Md. Shamimul Haque
          </Ext>{" "}
          in Rajshahi, Bangladesh
        </p>
        <p>
          Uses{" "}
          <Ext href="https://github.com/google-ai-edge/mediapipe">
            MediaPipe Holistic
          </Ext>{" "}
          and <Ext href="https://onnxruntime.ai">ONNX Runtime Web</Ext>.
          Dataset:{" "}
          <Ext href="https://www.kaggle.com/datasets/hasanssl/bdslw401">
            BdSLW401
          </Ext>
          . <Ext href="./THIRD-PARTY-NOTICES.txt">Licences</Ext>
        </p>
      </div>
    </footer>
  )
}
