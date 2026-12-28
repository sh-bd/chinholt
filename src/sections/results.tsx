import { ShieldCheckIcon } from "lucide-react"

import { cn } from "@/lib/utils"

const TRAINING = [
  [
    "Signer-adversarial head",
    "A second head tries to guess who is signing. The model is penalised when it can, so it learns the sign, not the signer.",
  ],
  [
    "Cross-signer contrastive loss",
    "The same word from different people is pulled together, different words are pushed apart.",
  ],
  [
    "Mirror augmentation",
    "Clips are flipped left to right during training, so a sign works with either hand.",
  ],
  [
    "Heavy augmentation",
    "Random rotation, scale, shear, arm length, hand drop-outs and frame holds mimic real cameras and real people.",
  ],
  [
    "Distillation",
    "Three independently trained models teach one student, which keeps their accuracy in a single 3 MB model.",
  ],
]

// shares of all test signs, they add up to 100%
const SHARES = [
  {
    name: "First answer is right",
    share: 87.5,
    color: "bg-foreground",
  },
  {
    name: "Right word is second to fifth",
    share: 10.1,
    color: "bg-mark",
  },
  {
    name: "Not in the top five",
    share: 2.4,
    color: "bg-foreground/25",
  },
]

export function Results() {
  return (
    <section
      id="results"
      aria-labelledby="results-title"
      className="wrap pt-20 md:pt-28"
    >
      <h2 id="results-title" className="max-w-[24ch] heading">
        Tested on people it had never seen
      </h2>

      <div className="mt-8 rounded-2xl bg-card p-5 ring-1 ring-border md:p-8">
        <dl className="flex flex-wrap gap-x-14 gap-y-4">
          {[
            ["87.5%", "top-1 accuracy"],
            ["97.6%", "top-5 accuracy"],
          ].map(([value, name]) => (
            <div key={name} className="flex flex-col-reverse">
              <dt className="text-muted-foreground">{name}</dt>
              <dd className="text-5xl leading-none font-semibold tabular-nums md:text-7xl">
                {value}
              </dd>
            </div>
          ))}
        </dl>
        <div aria-hidden="true" className="mt-8 flex h-10 gap-0.5">
          {SHARES.map(({ name, share, color }) => (
            <span
              key={name}
              className={cn("first:rounded-l-md last:rounded-r-md", color)}
              style={{ flexGrow: share, flexBasis: 0 }}
            />
          ))}
        </div>
        <ul className="mt-4 flex flex-wrap gap-x-8 gap-y-2">
          {SHARES.map(({ name, share, color }) => (
            <li key={name} className="flex items-center gap-2">
              <span className={cn("size-3 rounded-sm", color)} />
              {name}
              <span className="text-muted-foreground tabular-nums">
                {share.toFixed(1)}%
              </span>
            </li>
          ))}
        </ul>
        <p className="mt-6 max-w-[80ch] border-t pt-6 text-pretty text-muted-foreground">
          Measured over 401 words on two signers of BdSLW401 (S04 and S08) who
          were left out of training completely. The model on this page uses the
          same recipe, retrained on all 18 signers. A live webcam differs from
          the recorded dataset, so expect lower accuracy here.
        </p>
      </div>

      <div className="mt-16 grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
        <h3 className="text-3xl leading-tight font-semibold text-balance">
          How it learned the sign, not the signer
        </h3>
        {TRAINING.map(([name, text]) => (
          <div key={name} className="border-t pt-4">
            <h4 className="font-semibold">{name}</h4>
            <p className="mt-1 text-pretty text-muted-foreground">{text}</p>
          </div>
        ))}
      </div>

      <div className="mt-16 flex flex-col gap-4 rounded-2xl bg-board p-6 text-board-ink sm:flex-row sm:items-center sm:gap-6 md:p-8">
        <ShieldCheckIcon className="size-10 shrink-0" strokeWidth={1.5} />
        <div>
          <h3 className="text-2xl leading-tight font-semibold">
            No video, image or landmark ever leaves your device
          </h3>
          <p className="mt-2 max-w-[80ch] text-pretty text-board-dim">
            MediaPipe HolisticLandmarker finds your pose and hands, and ONNX
            Runtime runs the model, both inside this browser tab.
          </p>
        </div>
      </div>
    </section>
  )
}
