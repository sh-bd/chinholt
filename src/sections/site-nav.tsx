import { MenuIcon, MoonIcon, SunIcon, VideoIcon } from "lucide-react"
import { useState } from "react"

import { Button } from "@/components/ui/button"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { useTheme } from "@/hooks/use-theme"

const LINKS = [
  ["#vocab", "Words"],
  ["#how", "How it works"],
  ["#results", "Accuracy"],
]

export function SiteNav() {
  const { dark, toggle } = useTheme()
  const [open, setOpen] = useState(false)
  return (
    <header className="sticky top-0 z-30 bg-background">
      <nav className="wrap flex h-16 items-center gap-1" aria-label="Main">
        <a
          href="#top"
          className="mr-auto flex items-center gap-2.5 rounded-md text-xl font-semibold outline-none focus-visible:ring-3 focus-visible:ring-ring/50 md:mr-6"
        >
          <img src="./favicon.svg" alt="" className="size-8" />
          ChinhoLT
        </a>
        <div className="mr-auto hidden gap-1 md:flex">
          {LINKS.map(([href, text]) => (
            <Button key={href} asChild variant="ghost" size="lg">
              <a href={href}>{text}</a>
            </Button>
          ))}
        </div>
        <Button
          variant="ghost"
          size="icon-lg"
          onClick={toggle}
          aria-label={dark ? "Switch to light theme" : "Switch to dark theme"}
        >
          {dark ? <SunIcon /> : <MoonIcon />}
        </Button>
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger asChild>
            <Button
              variant="ghost"
              size="icon-lg"
              aria-label="Menu"
              className="md:hidden"
            >
              <MenuIcon />
            </Button>
          </PopoverTrigger>
          <PopoverContent align="end" className="w-48 gap-1 p-1">
            {LINKS.map(([href, text]) => (
              <Button
                key={href}
                asChild
                variant="ghost"
                className="h-10 justify-start"
              >
                <a href={href} onClick={() => setOpen(false)}>
                  {text}
                </a>
              </Button>
            ))}
          </PopoverContent>
        </Popover>
        <Button asChild size="lg" className="ml-1 px-3.5">
          <a href="#demo">
            <VideoIcon />
            Try it
          </a>
        </Button>
      </nav>
    </header>
  )
}
