import { useEffect, useRef } from 'react'
import * as m from 'motion/react-m'
import { ArrowLeft, ArrowRight, ArrowUpRight } from 'lucide-react'
import { projects, type Project } from '../../data/site.config'
import { closeProject, openProject } from '../../hooks/useHashRoute'
import { stopScroll } from '../../hooks/useSmoothScroll'
import { EditableText, hasContent } from '../../components/ui/Editable'
import { ProjectArt } from './ProjectArt'
import { StatusTag } from './StatusTag'

const ease = [0.22, 1, 0.36, 1] as const

function Block({ index, title, children }: { index: string; title: string; children: React.ReactNode }) {
  return (
    <m.section
      className="cs-block"
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-10% 0px' }}
      transition={{ duration: 0.7, ease }}
    >
      <p className="label cs-block__label">
        <span className="accent">{index}</span> {title}
      </p>
      <div className="cs-block__body">{children}</div>
    </m.section>
  )
}

export function CaseStudy({ project }: { project: Project }) {
  const scroller = useRef<HTMLDivElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  const i = projects.findIndex((p) => p.slug === project.slug)
  const next = projects[(i + 1) % projects.length]

  useEffect(() => {
    stopScroll(true)
    document.body.style.overflow = 'hidden'
    closeRef.current?.focus({ preventScroll: true, focusVisible: false } as FocusOptions)
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && closeProject()
    window.addEventListener('keydown', onKey)
    return () => {
      stopScroll(false)
      document.body.style.overflow = ''
      window.removeEventListener('keydown', onKey)
    }
  }, [])

  useEffect(() => {
    scroller.current?.scrollTo({ top: 0 })
  }, [project.slug])

  // Build the numbered list of sections that actually have content on this build.
  let n = 0
  const idx = () => String(++n).padStart(2, '0')
  const links = [
    project.links.github && { label: 'GitHub repository', href: project.links.github },
    project.links.demo && { label: 'Live demo', href: project.links.demo },
  ].filter(Boolean) as { label: string; href: string }[]

  return (
    <m.div
      className="cs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cs-title"
      initial={{ clipPath: 'inset(100% 0 0 0)' }}
      animate={{ clipPath: 'inset(0% 0 0 0)' }}
      exit={{ clipPath: 'inset(0 0 100% 0)' }}
      transition={{ duration: 0.75, ease: [0.65, 0, 0.35, 1] }}
    >
      <div ref={scroller} className="cs__scroll" data-lenis-prevent>
        <div className="cs__bar shell">
          <button ref={closeRef} className="cs__back" onClick={closeProject} type="button">
            <ArrowLeft size={16} strokeWidth={1.5} /> All work
          </button>
          <span className="label">
            Case study {project.index} / 0{projects.length}
          </span>
        </div>

        <header className="cs__hero shell">
          <m.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35, duration: 0.9, ease }}>
            <p className="label">{project.kicker}</p>
            <h1 id="cs-title" className="cs__title">
              {project.title}
            </h1>
            <div className="cs__meta">
              <StatusTag status={project.status} />
              <ul className="cs__focus">
                {project.focus.map((f) => (
                  <li key={f}>{f}</li>
                ))}
              </ul>
              {hasContent(project.year) && <EditableText value={project.year} as="span" className="mono cs__year" />}
            </div>
          </m.div>
          <m.div
            className="cs__art"
            initial={{ opacity: 0, scale: 1.05 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.45, duration: 1.1, ease }}
          >
            <ProjectArt kind={project.artwork} />
            <span className="cs__art-note mono">Abstract artwork — not a product screenshot</span>
          </m.div>
        </header>

        <div className="cs__body shell">
          <Block index={idx()} title="What I built">
            <EditableText value={project.overview} className="cs-lead" />
          </Block>
          <Block index={idx()} title="The business question">
            <EditableText value={project.problem} />
          </Block>
          {hasContent(project.approach) && (
            <Block index={idx()} title="Approach">
              <EditableText value={project.approach} />
            </Block>
          )}
          {project.investigate.length > 0 && (
            <Block index={idx()} title="What you can investigate">
              <ul className="cs-investigate">
                {project.investigate.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ul>
            </Block>
          )}
          {project.architecture.length > 0 && (
            <Block index={idx()} title="Architecture">
              <ol className="cs-arch">
                {project.architecture.map((a, k) => (
                  <li key={a.label}>
                    <span className="mono">{String(k + 1).padStart(2, '0')}</span>
                    <strong>{a.label}</strong>
                    <span>{a.detail}</span>
                  </li>
                ))}
              </ol>
            </Block>
          )}
          {project.dataFlow.length > 0 && (
            <Block index={idx()} title="Data flow">
              <ol className="cs-flow">
                {project.dataFlow.map((d, k) => (
                  <li key={d}>
                    <span>{d}</span>
                    {k < project.dataFlow.length - 1 && <ArrowRight size={14} strokeWidth={1.25} aria-hidden="true" />}
                  </li>
                ))}
              </ol>
            </Block>
          )}
          {project.stack.length > 0 && (
            <Block index={idx()} title="Tools">
              <ul className="cs-stack">
                {project.stack.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ul>
            </Block>
          )}
          {hasContent(project.challenges) && (
            <Block index={idx()} title="Challenges">
              <EditableText value={project.challenges} />
            </Block>
          )}
          {hasContent(project.results) && (
            <Block index={idx()} title="Results">
              <EditableText value={project.results} />
            </Block>
          )}
          {project.screenshots.length > 0 && (
            <Block index={idx()} title="Screenshots">
              <div className="cs-shots">
                {project.screenshots.map((s) => (
                  <img key={s.src} src={s.src} alt={s.alt} loading="lazy" />
                ))}
              </div>
            </Block>
          )}
          {links.length > 0 && (
            <Block index={idx()} title="Links">
              <ul className="cs-links">
                {links.map((l) => (
                  <li key={l.href}>
                    <a href={l.href} target="_blank" rel="noopener noreferrer" className="btn btn--ghost">
                      {l.label} <ArrowUpRight size={15} strokeWidth={1.5} />
                    </a>
                  </li>
                ))}
              </ul>
            </Block>
          )}
        </div>

        <a
          href={`#/work/${next.slug}`}
          className="cs__next"
          onClick={(e) => {
            e.preventDefault()
            openProject(next.slug)
          }}
        >
          <span className="shell">
            <span className="label">Next case study</span>
            <span className="cs__next-title">
              {next.title} <ArrowRight size={28} strokeWidth={1} />
            </span>
          </span>
        </a>
      </div>
    </m.div>
  )
}
