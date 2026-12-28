import { SearchIcon } from "lucide-react"
import {
  memo,
  useCallback,
  useDeferredValue,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { WordPreview } from "@/components/word-preview"
import { setFilter, store } from "@/engine/recognizer"
import { filterWords, isLoanword, TOPICS, type Word } from "@/engine/words"
import { useMedia } from "@/hooks/use-media"
import { practise } from "@/lib/practise"
import { useStore } from "@/lib/store"
import { cn } from "@/lib/utils"

const PREVIEW = 40
const BLANK = "\u00a0" // keeps the line height until the words load

interface WordCellProps {
  word: Word
  index: number
  selected: boolean
  hitKey: number // changes when the word has just been recognised, else 0
  onSelect: (index: number) => void
}

const WordCell = memo(function WordCell({
  word,
  index,
  selected,
  hitKey,
  onSelect,
}: WordCellProps) {
  const quiet = !selected && "text-muted-foreground"
  return (
    <li className="border-r border-b">
      <button
        type="button"
        onClick={() => onSelect(index)}
        aria-pressed={selected}
        className={cn(
          "relative flex size-full flex-col px-4 py-3 text-left transition-colors outline-none focus-visible:z-10 focus-visible:ring-3 focus-visible:ring-ring focus-visible:ring-inset",
          selected
            ? "bg-mark text-mark-foreground focus-visible:ring-mark-foreground"
            : "hover:bg-muted"
        )}
      >
        {hitKey > 0 && (
          <span
            key={hitKey}
            className="pointer-events-none absolute inset-0 animate-hit bg-mark"
          />
        )}
        <span className="relative flex items-baseline justify-between gap-2">
          <span lang="bn" className="text-xl leading-snug font-semibold">
            {word.bn}
          </span>
          <span className={cn("text-xs tabular-nums", quiet)}>{word.id}</span>
        </span>
        <span className="relative text-sm leading-snug">
          {(isLoanword(word) ? word.en : word.roman) || BLANK}
        </span>
        {!isLoanword(word) && (
          <span className={cn("relative text-sm leading-snug", quiet)}>
            {word.en || BLANK}
          </span>
        )}
      </button>
    </li>
  )
})

function TopicFilter() {
  const words = useStore(store, (s) => s.words)
  const topic = useStore(store, (s) => s.topic)
  const counts = useMemo(
    () =>
      Object.fromEntries(
        TOPICS.map(([key]) => [key, filterWords(words, key, "").length])
      ),
    [words]
  )
  return (
    <ToggleGroup
      type="single"
      value={topic}
      onValueChange={(v) => v && setFilter({ topic: v })}
      aria-label="Topic"
      spacing={1}
      className="w-auto flex-wrap"
    >
      {[["all", "All words", "সব শব্দ"], ...TOPICS].map(([key, en, bn]) => (
        <ToggleGroupItem
          key={key}
          value={key}
          className="h-9 px-3 font-normal data-[state=on]:bg-foreground data-[state=on]:text-background"
        >
          {en}
          <span lang="bn" className="opacity-75 max-md:hidden">
            {bn}
          </span>
          <span className="text-[0.8125rem] tabular-nums opacity-75">
            {key === "all" ? words.length : counts[key]}
          </span>
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  )
}

export function Vocabulary() {
  const words = useStore(store, (s) => s.words)
  const topic = useStore(store, (s) => s.topic)
  const query = useStore(store, (s) => s.query)
  const lastHit = useStore(store, (s) => s.history[0])
  const wide = useMedia("(min-width: 64rem)")
  const [picked, setPicked] = useState<number | null>(null)
  const [open, setOpen] = useState(false)
  const [expanded, setExpanded] = useState(false)
  const list = useRef<HTMLUListElement>(null)
  const deferredQuery = useDeferredValue(query)
  const found = useMemo(
    () => filterWords(words, topic, deferredQuery),
    [words, topic, deferredQuery]
  )
  const collapsed = !expanded && topic === "all" && !deferredQuery.trim()
  const shown = collapsed ? found.slice(0, PREVIEW) : found
  // follow the filter when it hides the picked word
  const selected =
    picked !== null && found.includes(picked) ? picked : (found[0] ?? null)

  // "Show all" removes itself, so the focus moves to the first new word
  useEffect(() => {
    if (expanded)
      list.current?.children[PREVIEW]?.querySelector("button")?.focus()
  }, [expanded])

  const select = useCallback((index: number) => {
    setPicked(index)
    setOpen(true)
  }, [])
  const preview = selected !== null && (
    <WordPreview
      index={selected}
      onStep={(by) => {
        const at = found.indexOf(selected) + by
        setPicked(found[(at + found.length) % found.length])
      }}
      onPractise={() => {
        setOpen(false)
        practise(selected)
      }}
    />
  )

  return (
    <section
      id="vocab"
      aria-labelledby="vocab-title"
      className="wrap pt-20 md:pt-28"
    >
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-5">
        <div>
          <h2 id="vocab-title" className="heading">
            <span lang="bn">৪০১টি শব্দ</span>, 401 words to learn
          </h2>
          <p className="mt-2 max-w-[60ch] text-pretty text-muted-foreground">
            Pick a word to see how it is signed. These are also the only signs
            the model can recognise.
          </p>
        </div>
        <div className="relative w-full sm:w-80">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            value={query}
            onChange={(e) => setFilter({ query: e.target.value })}
            placeholder="মা, maa or mother"
            aria-label="Search words in Bangla, romanised or English"
            className="h-11 bg-card pl-9 text-base md:text-base"
          />
        </div>
      </div>

      <div className="mt-6">
        <TopicFilter />
      </div>
      <p
        role="status"
        className="mt-5 mb-2 text-sm text-muted-foreground tabular-nums"
      >
        {found.length === words.length
          ? `${words.length} words`
          : `${found.length} of ${words.length} words`}
      </p>

      {found.length > 0 ? (
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
          <div>
            <ul
              ref={list}
              className="grid grid-cols-2 overflow-hidden rounded-xl border-t border-l bg-card sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5"
            >
              {shown.map((i) => (
                <WordCell
                  key={words[i].id}
                  word={words[i]}
                  index={i}
                  selected={wide ? i === selected : i === picked}
                  hitKey={lastHit?.index === i ? lastHit.key : 0}
                  onSelect={select}
                />
              ))}
            </ul>
            {collapsed && (
              <Button
                variant="outline"
                className="mt-4 h-11 w-full text-base"
                onClick={() => setExpanded(true)}
              >
                Show all {words.length} words
              </Button>
            )}
          </div>
          {wide ? (
            <aside aria-label="Selected word" className="sticky top-20">
              {preview}
            </aside>
          ) : (
            <Dialog open={open} onOpenChange={setOpen}>
              <DialogContent className="max-h-[calc(100svh-2rem)] overflow-y-auto p-5">
                <DialogTitle>How to sign it</DialogTitle>
                <DialogDescription className="sr-only">
                  A looping animation of the sign
                </DialogDescription>
                {preview}
              </DialogContent>
            </Dialog>
          )}
        </div>
      ) : (
        <div className="grid justify-items-center gap-3 rounded-xl border border-dashed px-6 py-14 text-center">
          <p>No word matches this search</p>
          <Button
            variant="secondary"
            onClick={() => setFilter({ topic: "all", query: "" })}
          >
            Show all words
          </Button>
        </div>
      )}
    </section>
  )
}
