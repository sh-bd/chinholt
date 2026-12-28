import { PracticePanel } from "@/components/demo/practice-panel"
import { ResultPanel } from "@/components/demo/result-panel"
import { StageCard } from "@/components/demo/stage-card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { randomTarget, setTarget, store } from "@/engine/recognizer"
import { DEMO_ID } from "@/lib/practise"
import { useStore } from "@/lib/store"
import { cn } from "@/lib/utils"

const TAB = "h-full px-4 text-base"
const PANEL = "rounded-xl bg-card p-5 text-base ring-1 ring-border"

export function Demo() {
  const practising = useStore(store, (s) => s.target !== null)
  return (
    <section
      id={DEMO_ID}
      aria-labelledby="demo-title"
      className="wrap pt-20 md:pt-24"
    >
      <Tabs
        value={practising ? "practise" : "recognise"}
        onValueChange={(v) =>
          v === "practise" ? randomTarget() : setTarget(null)
        }
        className="gap-5"
      >
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 id="demo-title" className="heading">
            {practising ? "Copy the sign" : "Sign to your camera"}
          </h2>
          <TabsList className="h-11! p-1">
            <TabsTrigger value="recognise" className={TAB}>
              Recognise
            </TabsTrigger>
            <TabsTrigger value="practise" className={TAB}>
              Practise
            </TabsTrigger>
          </TabsList>
        </div>
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_384px]">
          <StageCard />
          <TabsContent value="recognise" className={cn(PANEL, "lg:self-start")}>
            <ResultPanel />
          </TabsContent>
          <TabsContent
            value="practise"
            className={cn(PANEL, "max-lg:order-first")}
          >
            <PracticePanel />
          </TabsContent>
        </div>
      </Tabs>
    </section>
  )
}
