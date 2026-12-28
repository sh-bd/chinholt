export const NCLS = 401

export interface Word {
  id: string
  bn: string
  roman: string
  en: string
  topic: string
}

// Topic groups follow the order of the BdSLW401 word list.
export const TOPICS: [key: string, en: string, bn: string][] = [
  ["family", "Family & relations", "পরিবার"],
  ["food", "Food", "খাবার"],
  ["people", "Clothing, care & people", "পোশাক ও মানুষ"],
  ["items", "Everyday items", "নিত্যব্যবহার্য"],
  ["home", "Home", "ঘরবাড়ি"],
  ["tools", "Tools & objects", "সরঞ্জাম"],
  ["health", "Health", "স্বাস্থ্য"],
]

// shown until labels.json arrives, or if it cannot be loaded
export const PLACEHOLDER_WORDS: Word[] = Array.from(
  { length: NCLS },
  (_, i) => {
    const id = `W${String(i + 1).padStart(3, "0")}`
    return { id, bn: id, roman: "", en: "", topic: "" }
  }
)

const letters = (s: string) => s.toLowerCase().replace(/[^a-z]/g, "")

// true when the romanised word is already the English word, e.g. "Chocolate"
export const isLoanword = (w: Word) =>
  !!w.roman && letters(w.roman) === letters(w.en)

export function gloss(w: Word) {
  if (!w.roman) return ""
  return isLoanword(w) ? w.en : `${w.roman} · ${w.en}`
}

// indexes of the words that match a topic and a search text
export function filterWords(words: Word[], topic: string, query: string) {
  const q = query.trim().toLowerCase()
  const out: number[] = []
  words.forEach((w, i) => {
    if (topic !== "all" && w.topic !== topic) return
    if (q && !`${w.id} ${w.bn} ${w.roman} ${w.en}`.toLowerCase().includes(q))
      return
    out.push(i)
  })
  return out
}

export const glossWithId = (w: Word) =>
  [gloss(w), w.id].filter(Boolean).join(" · ")

export async function fetchWords(): Promise<Word[] | null> {
  const r = await fetch(new URL("labels.json", document.baseURI))
  const l = r.ok ? await r.json() : null
  return Array.isArray(l) && l.length === NCLS ? l : null
}
