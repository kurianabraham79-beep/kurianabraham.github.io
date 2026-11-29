import { lazy, Suspense, useEffect, useRef } from 'react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { ArrowRight, ArrowUpRight, Play } from 'lucide-react'
import { heroFacts, identity, pipelineStages, type StageId } from '../../data/site.config'
import { MagneticButton } from '../../components/ui/MagneticButton'
import { StageIcon } from '../Pipeline/StageIcon'
import { ClientOnly } from '../../components/ui/ClientOnly'
import { scrollToTarget } from '../../hooks/useSmoothScroll'
import { frameState, useAppStore } from '../../store/useAppStore'
import './hero.css'

// Both globe variants (and the land-mask data they share) load on demand.
const GlobeScene = lazy(() => import('../../components/three/GlobeScene'))
const FallbackGlobe = lazy(() => import('../../components/three/FallbackGlobe').then((m) => ({ default: m.FallbackGlobe })))

export function Hero() {
  const webgl = useAppStore((s) => s.webgl)
  const reducedMotion = useAppStore((s) => s.reducedMotion)
  const setSceneReady = useAppStore((s) => s.setSceneReady)
  const startTour = useAppStore((s) => s.startTour)
  const setActiveStage = useAppStore((s) => s.setActiveStage)
  const root = useRef<HTMLElement>(null)

  useEffect(() => {
    if (!webgl) setSceneReady()
  }, [webgl, setSceneReady])

  // Hero copy is revealed with CSS animations that start on first paint —
  // it never waits for the intro or the WebGL chunk (good for LCP).

  // Scroll: feed hero progress to the 3D camera; drift the copy away.
  useEffect(() => {
    const el = root.current
    if (!el) return
    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: el,
        start: 'top top',
        end: 'bottom top',
        onUpdate: (self) => (frameState.heroProgress = self.progress),
      })
      if (!reducedMotion) {
        gsap.to('.hero__copy', {
          yPercent: -18,
          autoAlpha: 0.15,
          ease: 'none',
          scrollTrigger: { trigger: el, start: 'top top', end: 'bottom 30%', scrub: true },
        })
      }
    }, el)
    return () => ctx.revert()
  }, [reducedMotion])

  const explore = () => scrollToTarget('work')
  const tour = () => {
    startTour()
    scrollToTarget('pipeline')
  }
  const openStage = (id: StageId) => {
    setActiveStage(id)
    scrollToTarget('pipeline')
  }

  return (
    <section ref={root} id="intro" className="hero" aria-labelledby="hero-title" data-chapter="intro">
      <div className="hero__canvas">
        <ClientOnly idle>
          <Suspense fallback={null}>{webgl ? <GlobeScene onReady={setSceneReady} /> : <FallbackGlobe />}</Suspense>
        </ClientOnly>
      </div>
      <div className="hero__veil" aria-hidden="true" />

      <div className="shell hero__inner">
        <div className="hero__copy">
          <p className="label hero__label">{identity.name}</p>
          <h1 id="hero-title" className="hero__title">
            <span className="split-line">
              <span>{identity.title}</span>
            </span>
            <span className="split-line">
              <span>
                <span className="hero__amp">&amp;</span> <span className="accent">{identity.titleAccent}</span>
              </span>
            </span>
          </h1>
          <p className="hero__lead" data-hero-reveal>
            {identity.tagline}
          </p>
          <div className="hero__actions" data-hero-reveal>
            <MagneticButton className="btn btn--primary" onClick={explore}>
              Explore My Work <ArrowRight size={17} strokeWidth={1.5} />
            </MagneticButton>
            <button className="btn-play" onClick={tour} type="button">
              <span className="btn-play__icon">
                <Play size={13} strokeWidth={1.5} fill="currentColor" />
              </span>
              See the Pipeline
              <span className="btn-play__meta">4 stages</span>
            </button>
          </div>
          <dl className="hero__facts" data-hero-reveal>
            {heroFacts.map((f) => (
              <div key={f.label} className="hero__fact">
                <dt className="sr-only">{f.label}</dt>
                <dd>
                  <span className="hero__fact-value">{f.value}</span>
                  <span className="hero__fact-label">{f.label}</span>
                  {f.sub && <span className="hero__fact-sub">{f.sub}</span>}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </div>

      <div className="shell hero__strip" data-hero-reveal>
        <p className="label hero__strip-label">
          <span className="accent">/</span> What I do
        </p>
        <ol className="hero__stages">
          {pipelineStages.map((s) => (
            <li key={s.id}>
              <button className={`stage-tile stage-tile--${s.id}`} onClick={() => openStage(s.id)} type="button">
                <span className="stage-tile__head">
                  <span className="stage-tile__icon">
                    <StageIcon id={s.id} size={22} />
                  </span>
                  <span className="stage-tile__index mono">{s.index}</span>
                  <ArrowUpRight className="stage-tile__arrow" size={16} strokeWidth={1.25} />
                </span>
                <span className="stage-tile__name">{s.name}</span>
                <span className="stage-tile__caption mono">{s.caption}</span>
                <span className="stage-tile__text">{s.short}</span>
              </button>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
