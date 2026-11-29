import { useState } from 'react'
import { AnimatePresence } from 'motion/react'
import * as m from 'motion/react-m'
import { ArrowUpRight } from 'lucide-react'
import { projects } from '../../data/site.config'
import { openProject } from '../../hooks/useHashRoute'
import { ProjectArt } from './ProjectArt'
import { StatusTag } from './StatusTag'
import './projects.css'

export function Projects() {
  const [hover, setHover] = useState(0)
  const current = projects[hover]

  return (
    <section id="work" className="section work" aria-labelledby="work-title" data-chapter="work">
      <div className="shell">
        <header className="chapter-head">
          <p className="label">
            <span>03</span> — Selected Work
          </p>
          <h2 id="work-title">
            Case studies in <span className="accent">moving data</span> to decisions.
          </h2>
          <p>Each project opens into a full case study: the problem, the approach, the architecture and the data flow.</p>
        </header>

        <div className="work__grid">
          <ol className="work__list">
            {projects.map((p, i) => (
              <li key={p.slug} data-reveal>
                <a
                  href={`#/work/${p.slug}`}
                  className={`work-row${i === hover ? ' is-active' : ''}`}
                  onMouseEnter={() => setHover(i)}
                  onFocus={() => setHover(i)}
                  onClick={(e) => {
                    e.preventDefault()
                    openProject(p.slug)
                  }}
                >
                  <span className="work-row__index mono">{p.index}</span>
                  <span className="work-row__body">
                    <span className="work-row__kicker label">{p.kicker}</span>
                    <span className="work-row__title">{p.title}</span>
                    <span className="work-row__meta">
                      <StatusTag status={p.status} />
                      <span className="work-row__cta">
                        Read case study <ArrowUpRight size={15} strokeWidth={1.5} />
                      </span>
                    </span>
                  </span>
                  <span className="work-row__art-mobile" aria-hidden="true">
                    <ProjectArt kind={p.artwork} />
                  </span>
                </a>
              </li>
            ))}
          </ol>

          <div className="work__preview" aria-hidden="true">
            <div className="work__preview-frame">
              <AnimatePresence mode="popLayout" initial={false}>
                <m.div
                  key={current.slug}
                  className="work__preview-art"
                  initial={{ opacity: 0, scale: 1.04, filter: 'blur(8px)' }}
                  animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
                  exit={{ opacity: 0, scale: 0.98, filter: 'blur(6px)' }}
                  transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                >
                  <ProjectArt kind={current.artwork} />
                </m.div>
              </AnimatePresence>
              <span className="work__preview-corner label">
                {current.index} / 0{projects.length}
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
