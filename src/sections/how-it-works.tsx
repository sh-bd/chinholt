import { HandLegend } from "@/components/hand-legend"
import { SignFrames } from "@/components/sign-canvas"
import { store } from "@/engine/recognizer"
import { useStore } from "@/lib/store"

const EXAMPLE = 347

const STEPS = [
  [
    "Track",
    "MediaPipe Holistic finds 33 body points and 21 points on each hand in every frame. The sign is resampled to 16 frames.",
  ],
  [
    "Normalise",
    "Everything is centred on the shoulders and measured in shoulder widths, so distance to the camera and body size drop out.",
  ],
  [
    "Describe",
    "57 landmarks (15 face and body, 42 hand) each get 16 features: position, motion, hand shape in the palm’s own axes and finger bend. Another 80 describe whole-frame relations, like fingertip-to-face distances.",
  ],
  [
    "Look in space",
    "Attention lets every landmark look at every other within a frame, building one picture of the pose: which fingers touch, where the hand is against the body.",
  ],
  [
    "Look in time",
    "A multi-scale temporal CNN catches short movements, then a Transformer ties the whole sign together from start to end.",
  ],
  [
    "Decide",
    "A classifier scores all 401 words. The page shows the best five and how confident it is.",
  ],
]

const SPECS = [
  ["2.75 M", "parameters"],
  ["3 MB", "int8 model in your browser"],
  ["16 × 57", "frames × landmarks per sign"],
]

export function HowItWorks() {
  const word = useStore(store, (s) => s.words[EXAMPLE])
  return (
    <section
      id="how"
      aria-labelledby="how-title"
      className="wrap pt-20 md:pt-28"
    >
      <div className="grid gap-x-10 gap-y-4 lg:grid-cols-[1fr_1.2fr]">
        <h2 id="how-title" className="heading">
          It reads your skeleton, not your picture
        </h2>
        <p className="max-w-[62ch] text-lg leading-7 text-pretty text-muted-foreground">
          ChinhoLT never looks at raw pixels. It follows your body, arms and
          every finger joint, and learns how they move over time. That keeps it
          small, fast, private and far less sensitive to background, lighting,
          clothing or skin tone.
        </p>
      </div>

      <figure className="mt-8 overflow-hidden rounded-2xl bg-board text-board-ink">
        <SignFrames
          index={EXAMPLE}
          label={`The 16 frames of the sign for ${word.en || word.id}`}
          className="aspect-square w-full md:aspect-[4/1]"
        />
        <figcaption className="flex flex-wrap justify-between gap-x-6 gap-y-2 border-t border-board-line px-5 py-3 text-sm text-board-dim">
          <span>
            What the model sees: 16 frames of{" "}
            <span lang="bn" className="font-semibold text-board-ink">
              {word.bn}
            </span>{" "}
            {word.en && `(${word.en})`}
          </span>
          <HandLegend />
        </figcaption>
      </figure>

      <ol className="mt-10 grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
        {STEPS.map(([name, text], i) => (
          <li key={name} className="flex gap-4">
            <span className="grid size-8 shrink-0 place-items-center rounded-full bg-mark font-semibold text-mark-foreground tabular-nums">
              {i + 1}
            </span>
            <div>
              <h3 className="text-lg leading-8 font-semibold">{name}</h3>
              <p className="text-pretty text-muted-foreground">{text}</p>
            </div>
          </li>
        ))}
      </ol>

      <dl className="mt-12 flex flex-wrap gap-x-12 gap-y-4 border-t pt-6">
        {SPECS.map(([value, name]) => (
          <div
            key={name}
            className="flex flex-row-reverse items-baseline gap-2"
          >
            <dt className="text-muted-foreground">{name}</dt>
            <dd className="text-xl font-semibold tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}
