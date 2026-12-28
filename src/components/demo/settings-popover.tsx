import { SlidersHorizontalIcon } from "lucide-react"
import type { ReactNode } from "react"

import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import {
  Popover,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
} from "@/components/ui/popover"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Slider } from "@/components/ui/slider"
import { Switch } from "@/components/ui/switch"
import type { Calibration } from "@/engine/clip"
import { store, updateSettings } from "@/engine/recognizer"
import { useStore } from "@/lib/store"

const FRAMINGS: [Calibration, string][] = [
  ["auto", "Auto"],
  ["4:3", "Train video 4:3"],
  ["16:9", "Train video 16:9"],
  ["off", "Off"],
]

interface OptionProps {
  id: string
  name: string
  help: string
  children: ReactNode
}

function Option({ id, name, help, children }: OptionProps) {
  return (
    <div className="flex items-center justify-between gap-4">
      <div>
        <Label htmlFor={id}>{name}</Label>
        <p
          id={`${id}-help`}
          className="mt-0.5 text-[0.8125rem] leading-snug text-muted-foreground"
        >
          {help}
        </p>
      </div>
      {children}
    </div>
  )
}

export function SettingsPopover() {
  const settings = useStore(store, (s) => s.settings)
  const stats = useStore(store, (s) => s.stats)
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="outline" className="size-10" aria-label="Settings">
          <SlidersHorizontalIcon />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        className="w-[min(23rem,calc(100vw-2.5rem))] gap-5 p-5"
      >
        <PopoverTitle className="text-base">Settings</PopoverTitle>
        <Option
          id="opt-tta"
          name="Test-time augmentation"
          help="Averages 3 time-shifted views. Slower, barely more accurate"
        >
          <Switch
            id="opt-tta"
            aria-describedby="opt-tta-help"
            checked={settings.tta}
            onCheckedChange={(tta) => updateSettings({ tta })}
          />
        </Option>
        <Option
          id="opt-left"
          name="I sign left-handed"
          help="Mirrors the input so your dominant hand matches training"
        >
          <Switch
            id="opt-left"
            aria-describedby="opt-left-help"
            checked={settings.leftHanded}
            onCheckedChange={(leftHanded) => updateSettings({ leftHanded })}
          />
        </Option>
        <Option
          id="opt-calib"
          name="Body framing"
          help="Corrects camera aspect ratio and body proportions"
        >
          <Select
            value={settings.calib}
            onValueChange={(v) => updateSettings({ calib: v as Calibration })}
          >
            <SelectTrigger id="opt-calib" aria-describedby="opt-calib-help">
              <SelectValue />
            </SelectTrigger>
            <SelectContent position="popper" align="end">
              {FRAMINGS.map(([value, text]) => (
                <SelectItem key={value} value={value}>
                  {text}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Option>
        <div className="grid gap-3">
          <div className="flex items-baseline justify-between gap-4">
            <p className="font-medium" id="opt-window">
              Continuous window
            </p>
            <span className="tabular-nums">{settings.window.toFixed(1)} s</span>
          </div>
          <Slider
            aria-labelledby="opt-window"
            min={1}
            max={3.5}
            step={0.1}
            value={[settings.window]}
            onValueChange={([window]) => updateSettings({ window })}
          />
          <p className="text-[0.8125rem] leading-snug text-muted-foreground">
            How much recent motion counts as one sign
          </p>
        </div>
        {stats && (
          <p className="border-t pt-4 text-[0.8125rem] text-muted-foreground tabular-nums">
            {stats}
          </p>
        )}
      </PopoverContent>
    </Popover>
  )
}
