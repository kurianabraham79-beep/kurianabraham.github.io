import { AnimatePresence, LazyMotion, domAnimation } from 'motion/react'
import { projects } from './data/site.config'
import { Intro } from './components/animations/Intro'
import { ClientOnly } from './components/ui/ClientOnly'
import { ChapterRail } from './components/layout/ChapterRail'
import { Nav } from './components/layout/Nav'
import { useHashRoute } from './hooks/useHashRoute'
import { useScrollChoreography } from './hooks/useScrollChoreography'
import { useSmoothScroll } from './hooks/useSmoothScroll'
import { About } from './sections/About/About'
import { Contact } from './sections/Contact/Contact'
import { Hero } from './sections/Hero/Hero'
import { Pipeline } from './sections/Pipeline/Pipeline'
import { CaseStudy } from './sections/Projects/CaseStudy'
import { Projects } from './sections/Projects/Projects'
import { Skills } from './sections/Skills/Skills'
import { useAppStore } from './store/useAppStore'

export default function App() {
  useSmoothScroll()
  useScrollChoreography()
  useHashRoute()
  const route = useAppStore((s) => s.route)
  const project = route ? projects.find((p) => p.slug === route) : undefined

  return (
    <LazyMotion features={domAnimation} strict>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <ClientOnly>
        <Intro />
      </ClientOnly>
      <Nav />
      <ChapterRail />
      <main id="main" inert={project ? true : undefined}>
        <Hero />
        <Pipeline />
        <Projects />
        <Skills />
        <About />
        <Contact />
      </main>
      <AnimatePresence>{project && <CaseStudy key="case-study" project={project} />}</AnimatePresence>
    </LazyMotion>
  )
}
