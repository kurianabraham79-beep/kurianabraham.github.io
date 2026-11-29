import { useEffect, useRef, useState } from 'react'
import { AnimatePresence } from 'motion/react'
import * as m from 'motion/react-m'
import { ArrowLeft, ArrowRight, Pause, Play } from 'lucide-react'
import { pipelineStages, type StageId } from '../../data/site.config'
import { useAppStore } from '../../store/useAppStore'
import { useMediaQuery } from '../../hooks/useMediaQuery'
import { PipelineDiagram } from './PipelineDiagram'
import { StageIcon } from './StageIcon'
import './pipeline.css'

const TOUR_STEP_MS = 3600

export function Pipeline() {
  const active = useAppStore((s) => s.activeStage)
  const setActive = useAppStore((s) => s.setActiveStage)
  const tourToken = useAppStore((s) => s.tourToken)
  const vertical = useMediaQuery('(max-width: 767px)')
  const [touring, setTouring] = useState(false)
  const sectionRef = useRef<HTMLElement>(null)
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([])

  const index = pipelineStages.findIndex((s) => s.id === active)
  const stage = pipelineStages[index]

  // "See the Pipeline" → start a guided tour once the section is reached.
  useEffect(() => {
    if (tourToken > 0) setTouring(true)
  }, [tourToken])

  useEffect(() => {
    if (!touring) return
    const id = window.setInterval(() => {
      const s = useAppStore.getState()
      const i = pipelineStages.findIndex((p) => p.id === s.activeStage)
      if (i >= pipelineStages.length - 1) {
        setTouring(false)
        return
      }
      s.setActiveStage(pipelineStages[i + 1].id)
    }, TOUR_STEP_MS)
    return () => window.clearInterval(id)
  }, [touring])

  const select = (id: StageId, fromUser = true) => {
    if (fromUser) setTouring(false)
    setActive(id)
  }
  const step = (d: number) => {
    const i = (index + d + pipelineStages.length) % pipelineStages.length
    select(pipelineStages[i].id)
    tabRefs.current[i]?.focus()
  }

  const onTabKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      e.preventDefault()
      step(1)
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      e.preventDefault()
      step(-1)
    }
  }

  const next = pipelineStages[(index + 1) % pipelineStages.length]

  return (
    <section ref={sectionRef} id="pipeline" className="section pipeline" aria-labelledby="pipeline-title" data-chapter="pipeline">
      <div className="gridlines" aria-hidden="true" />
      <div className="shell">
        <header className="chapter-head" data-reveal-group>
          <p className="label">
            <span>02</span> — The Data Pipeline
          </p>
          <h2 id="pipeline-title">
            Ingest. Transform.
            <br />
            Validate. <span className="accent">Report.</span>
          </h2>
          <p>
            The way I think about every data problem. Select a stage to see what happens there — watch raw packets get cleaned,
            checked and turned into something people can trust.
          </p>
        </header>

        <div className="pipe-stage" data-reveal>
          <div className="pipe-toolbar">
            <div role="tablist" aria-label="Pipeline stages" className="pipe-tabs" onKeyDown={onTabKey}>
              {pipelineStages.map((s, i) => (
                <button
                  key={s.id}
                  ref={(el) => void (tabRefs.current[i] = el)}
                  role="tab"
                  id={`tab-${s.id}`}
                  aria-selected={s.id === active}
                  aria-controls="pipe-panel"
                  tabIndex={s.id === active ? 0 : -1}
                  className={`pipe-tab${s.id === active ? ' is-active' : ''}`}
                  onClick={() => select(s.id)}
                >
                  <span className="mono">{s.index}</span>
                  {s.name}
                </button>
              ))}
            </div>
            <button
              className="pipe-tour label"
              onClick={() => (touring ? setTouring(false) : (select('ingest', false), setTouring(true)))}
              type="button"
            >
              {touring ? <Pause size={12} /> : <Play size={12} />}
              {touring ? 'Pause tour' : 'Auto tour'}
            </button>
          </div>

          <PipelineDiagram vertical={vertical} active={active} onSelect={(id) => select(id)} />

          <div className="pipe-progress" aria-hidden="true">
            {pipelineStages.map((s, i) => (
              <span key={s.id} className={i <= index ? 'is-on' : ''}>
                {touring && s.id === active && <i style={{ animationDuration: `${TOUR_STEP_MS}ms` }} />}
              </span>
            ))}
          </div>

          <AnimatePresence mode="wait">
            <m.div
              key={stage.id}
              id="pipe-panel"
              role="tabpanel"
              aria-labelledby={`tab-${stage.id}`}
              className={`pipe-panel pipe-panel--${stage.id}`}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            >
              <div className="pipe-panel__main">
                <div className="pipe-panel__icon">
                  <StageIcon id={stage.id} size={30} />
                </div>
                <p className="label">
                  Stage {stage.index} / 04 · {stage.caption}
                </p>
                <h3>{stage.name}</h3>
                <p className="pipe-panel__summary">{stage.summary}</p>
                <p className="pipe-panel__detail">{stage.detail}</p>
              </div>
              <div className="pipe-panel__col">
                <p className="label">Tools &amp; practices</p>
                <ul className="pipe-list">
                  {stage.concepts.map((c, i) => (
                    <li key={c}>
                      <span className="mono">{String(i + 1).padStart(2, '0')}</span>
                      {c}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="pipe-panel__col">
                <p className="label">One record, order A-1043</p>
                <ul className="pipe-questions">
                  {stage.examples.map((q) => (
                    <li key={q} className={q.startsWith('✗') ? 'is-fail' : q.startsWith('✓') ? 'is-pass' : undefined}>
                      {q}
                    </li>
                  ))}
                </ul>
                <div className="pipe-nav">
                  <button className="pipe-nav__prev" onClick={() => step(-1)} aria-label="Previous stage" type="button">
                    <ArrowLeft size={16} strokeWidth={1.5} />
                  </button>
                  <button className="pipe-nav__next" onClick={() => step(1)} type="button">
                    <span>
                      <em className="label">Next</em>
                      {next.name}
                    </span>
                    <ArrowRight size={16} strokeWidth={1.5} />
                  </button>
                </div>
              </div>
            </m.div>
          </AnimatePresence>
        </div>
      </div>
    </section>
  )
}
