import { SquareIcon, UploadIcon, VideoIcon, XIcon } from "lucide-react"
import { useEffect, useRef } from "react"

import { SettingsPopover } from "@/components/demo/settings-popover"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import {
  attachStage,
  runUpload,
  startCamera,
  stopOrClear,
  store,
  updateSettings,
  type Mode,
  type Tone,
} from "@/engine/recognizer"
import { useStore } from "@/lib/store"
import { cn } from "@/lib/utils"

const TONE_DOT: Record<Tone, string> = {
  idle: "bg-screen-dim",
  loading: "bg-mark",
  ready: "bg-[#5fcf8e]",
  error: "bg-[#ff5a4d]",
}

const CHIP = "rounded-md bg-screen/80 px-2.5 py-1 text-sm text-screen-ink"

const MODE_ITEM =
  "h-10 px-3! data-[state=on]:bg-foreground data-[state=on]:text-background"

function StatusChip() {
  const status = useStore(store, (s) => s.status)
  const tone = useStore(store, (s) => s.tone)
  const recording = useStore(store, (s) => s.recording)
  return (
    <p className={cn(CHIP, "flex items-center gap-2 tabular-nums")}>
      <span
        className={cn(
          "size-2 shrink-0 rounded-full",
          recording ? "bg-[#ff5a4d] motion-safe:animate-pulse" : TONE_DOT[tone]
        )}
      />
      <span role="status" className={cn(recording && "sr-only")}>
        {status}
      </span>
      {recording && `Recording sign, ${recording}`}
    </p>
  )
}

function HandChip({ side }: { side: "L" | "R" }) {
  const on = useStore(store, (s) => (side === "L" ? s.handL : s.handR))
  const color = side === "L" ? "bg-screen-left" : "bg-screen-right"
  return (
    <span
      className={cn(CHIP, "flex items-center gap-2", !on && "text-screen-dim")}
    >
      <span
        className={cn(
          "size-2 rounded-full",
          on ? color : "ring-1 ring-screen-dim ring-inset"
        )}
      />
      <span>
        {side === "L" ? "Left" : "Right"}
        <span className="max-sm:sr-only"> hand</span>
      </span>
      <span className="sr-only">{on ? "detected" : "not detected"}</span>
    </span>
  )
}

// The answer sits on the picture like a subtitle, so nobody has to look away.
function Subtitle() {
  const word = useStore(store, (s) =>
    s.prediction ? s.words[s.prediction.top[0].index] : null
  )
  const settled = useStore(
    store,
    (s) => s.phase !== "live" && !!s.prediction?.sure
  )
  const phase = useStore(store, (s) => s.phase)
  const message = useStore(store, (s) => s.message)
  const starting = useStore(store, (s) => s.stage === "starting")
  return (
    <>
      {word && !starting && (
        <div className="absolute inset-x-3 bottom-9 flex justify-center text-center">
          <p
            className={cn(
              "rounded-lg bg-screen/85 px-5 py-2",
              settled ? "text-screen-ink" : "text-screen-dim"
            )}
          >
            <span
              lang="bn"
              className="block text-3xl leading-tight font-semibold sm:text-4xl"
            >
              {word.bn}
            </span>
            {settled ? word.en : `${word.en}?`}
          </p>
        </div>
      )}
      <p aria-live="polite" className="sr-only">
        {phase === "final" && word && `${word.bn}, ${word.en}. ${message}`}
      </p>
    </>
  )
}

// a framing guide: head, shoulders and both hands inside the picture
function FramingGuide() {
  return (
    <svg
      viewBox="0 0 320 200"
      aria-hidden="true"
      className="absolute inset-0 size-full text-screen-raised"
    >
      <g fill="currentColor">
        <ellipse cx="160" cy="62" rx="21" ry="26" />
        <path d="M150 80h20v18l30 7q14 4 16 18l8 77H96l8-77q2-14 16-18l30-7z" />
      </g>
    </svg>
  )
}

function EmptyStage() {
  const ready = useStore(store, (s) => s.ready)
  const loadPct = useStore(store, (s) => s.loadPct)
  const failed = useStore(store, (s) => s.tone === "error")
  const stage = useStore(store, (s) => s.stage)
  return (
    <>
      <FramingGuide />
      <div className="absolute inset-x-0 bottom-10 grid justify-items-center gap-1 px-6 text-center sm:bottom-12">
        <p className="text-xl font-medium">
          {stage === "starting" ? "Waiting for the camera" : "Camera is off"}
        </p>
        <p className="max-w-sm text-pretty text-screen-dim">
          Head, shoulders and hands should fit the picture. A video file should
          show one sign
        </p>
        {!ready && !failed && (
          <Progress
            value={loadPct}
            aria-label="Loading the model"
            className="mt-3 w-48 bg-screen-raised *:data-[slot=progress-indicator]:bg-mark"
          />
        )}
      </div>
    </>
  )
}

export function StageCard() {
  const canvas = useRef<HTMLCanvasElement>(null)
  const video = useRef<HTMLVideoElement>(null)
  const file = useRef<HTMLInputElement>(null)
  const ready = useStore(store, (s) => s.ready)
  const stage = useStore(store, (s) => s.stage)
  const drawn = useStore(store, (s) => s.drawn)
  const mirrored = useStore(store, (s) => s.mirrored)
  const mode = useStore(store, (s) => s.settings.mode)
  const live = stage === "live"
  const canStart = ready && (stage === "empty" || stage === "held")

  useEffect(() => attachStage(canvas.current!, video.current!), [])

  return (
    <div className="min-w-0">
      <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-screen text-screen-ink sm:aspect-[16/10]">
        <canvas
          ref={canvas}
          aria-label="Camera or video with the tracked skeleton"
          role="img"
          className={cn(
            "block size-full object-contain",
            mirrored && "-scale-x-100"
          )}
        />
        <video ref={video} playsInline muted className="hidden" />
        {!drawn && (stage === "empty" || stage === "starting") && (
          <EmptyStage />
        )}
        <div className="absolute inset-x-3 top-3 flex items-start gap-2">
          <StatusChip />
          <span className="ml-auto flex shrink-0 gap-2">
            <HandChip side="L" />
            <HandChip side="R" />
          </span>
        </div>
        <Subtitle />
        <p className="absolute right-3 bottom-3 text-xs text-screen-ink [text-shadow:0_1px_2px_#000]">
          ChinhoLT · Haque et al.
        </p>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        {live ? (
          <Button className="h-10 px-4" onClick={stopOrClear}>
            <SquareIcon />
            Stop camera
          </Button>
        ) : (
          <Button
            className="h-10 px-4"
            disabled={!canStart}
            onClick={startCamera}
          >
            <VideoIcon />
            Start camera
          </Button>
        )}
        <Button
          variant="outline"
          className="h-10 px-4"
          disabled={!canStart}
          onClick={() => file.current!.click()}
        >
          <UploadIcon />
          Try a video file
        </Button>
        <input
          ref={file}
          type="file"
          accept="video/*"
          hidden
          onChange={(e) => {
            const picked = e.target.files?.[0]
            e.target.value = ""
            if (picked) runUpload(picked)
          }}
        />
        {stage === "held" && (
          <Button variant="ghost" className="h-10 px-3" onClick={stopOrClear}>
            <XIcon />
            Clear
          </Button>
        )}
        <div className="flex items-center gap-2 sm:ml-auto">
          <ToggleGroup
            type="single"
            variant="outline"
            spacing={0}
            value={mode}
            onValueChange={(v) => v && updateSettings({ mode: v as Mode })}
            aria-label="Recognition mode"
          >
            <ToggleGroupItem value="auto" className={MODE_ITEM}>
              One sign at a time
            </ToggleGroupItem>
            <ToggleGroupItem value="continuous" className={MODE_ITEM}>
              Continuous
            </ToggleGroupItem>
          </ToggleGroup>
          <SettingsPopover />
        </div>
      </div>
    </div>
  )
}
