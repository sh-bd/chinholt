import { useFragmentJump } from "@/hooks/use-fragment-jump"
import { Demo } from "@/sections/demo"
import { Footer } from "@/sections/footer"
import { Hero } from "@/sections/hero"
import { HowItWorks } from "@/sections/how-it-works"
import { Results } from "@/sections/results"
import { SiteNav } from "@/sections/site-nav"
import { Vocabulary } from "@/sections/vocabulary"

export default function App() {
  useFragmentJump()

  return (
    <>
      <SiteNav />
      <main>
        <Hero />
        <Demo />
        <Vocabulary />
        <HowItWorks />
        <Results />
      </main>
      <Footer />
    </>
  )
}
