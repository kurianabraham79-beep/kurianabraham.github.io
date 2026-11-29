import { useEffect, useMemo, useRef, useState } from 'react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { about } from '../../data/site.config'
import { useAppStore } from '../../store/useAppStore'
import { hash } from '../../utils/hash'
import './about.css'

const N = 96
const W = 520
const H = 520
const PHASES = ['Raw data', 'Engineering', 'Decision'] as const

/**
 * Scroll-scrubbed abstract figure: scattered raw points → an ordered grid
 * (engineering) → a single directed line (a decision).
 */
function useFigure() {
  return useMemo(() => {
    const cols = 12
    return Array.from({ length: N }, (_, i) => {
      // raw: noisy cloud
      const ang = hash(i * 1.31) * Math.PI * 2
      const rad = Math.sqrt(hash(i * 2.17)) * 210
      const raw = { x: W / 2 + Math.cos(ang) * rad, y: H / 2 + Math.sin(ang) * rad * 0.9 }
      // engineered: a tidy grid
      const gx = i % cols
      const gy = Math.floor(i / cols)
      const grid = { x: 90 + gx * 31, y: 152 + gy * 31 }
      // decision: points converge onto one rising line ending in an arrow tip
      const t = i / (N - 1)
      const line = { x: 80 + t * 360, y: 400 - t * 260 - Math.sin(t * Math.PI) * 30 }
      const hot = i % 9 === 0
      return { raw, grid, line, hot, r: 1.6 + hash(i * 4.4) * 2.2 }
    })
  }, [])
}

export function About() {
  const pts = useFigure()
  const reducedMotion = useAppStore((s) => s.reducedMotion)
  const ref = useRef<HTMLElement>(null)
  const dots = useRef<(SVGCircleElement | null)[]>([])
  const pathRef = useRef<SVGPathElement>(null)
  const [phase, setPhase] = useState(0)

  useEffect(() => {
    const place = (p: number) => {
      // p: 0..1 → 0..0.5 raw→grid, 0.5..1 grid→line
      const a = gsap.utils.clamp(0, 1, p * 2)
      const b = gsap.utils.clamp(0, 1, p * 2 - 1)
      const ea = gsap.parseEase('power2.inOut')(a)
      const eb = gsap.parseEase('power2.inOut')(b)
      pts.forEach((pt, i) => {
        const d = dots.current[i]
        if (!d) return
        const x1 = pt.raw.x + (pt.grid.x - pt.raw.x) * ea
        const y1 = pt.raw.y + (pt.grid.y - pt.raw.y) * ea
        const x = x1 + (pt.line.x - x1) * eb
        const y = y1 + (pt.line.y - y1) * eb
        d.setAttribute('cx', x.toFixed(1))
        d.setAttribute('cy', y.toFixed(1))
      })
      if (pathRef.current) pathRef.current.style.strokeDashoffset = String(600 * (1 - eb))
      setPhase(p < 0.3 ? 0 : p < 0.72 ? 1 : 2)
    }
    if (reducedMotion) {
      place(1)
      return
    }
    place(0)
    const st = ScrollTrigger.create({
      trigger: ref.current,
      start: 'top 70%',
      end: 'bottom 60%',
      scrub: 0.6,
      onUpdate: (s) => place(s.progress),
    })
    return () => st.kill()
  }, [pts, reducedMotion])

  return (
    <section ref={ref} id="about" className="section about" aria-labelledby="about-title" data-chapter="about">
      <div className="gridlines" aria-hidden="true" />
      <div className="shell about__grid">
        <div className="about__figure">
          <svg
            viewBox={`0 0 ${W} ${H}`}
            role="img"
            aria-label="Abstract figure: scattered raw data becomes an ordered structure, then a single decision line"
          >
            <circle cx={W / 2} cy={H / 2} r={240} className="about__frame" />
            <path
              ref={pathRef}
              d={`M${pts.map((p) => `${p.line.x.toFixed(1)},${p.line.y.toFixed(1)}`).join(' L')}`}
              className="about__line"
            />
            <path d="M428,134 L441,140 L432,151" className="about__tip" style={{ opacity: phase === 2 ? 1 : 0 }} />
            {pts.map((p, i) => (
              <circle
                key={i}
                ref={(el) => void (dots.current[i] = el)}
                r={p.r}
                className={p.hot ? 'is-hot' : ''}
                cx={p.raw.x}
                cy={p.raw.y}
              />
            ))}
          </svg>
          <ol className="about__phases">
            {PHASES.map((ph, i) => (
              <li key={ph} className={i === phase ? 'is-active' : ''}>
                <span className="mono">0{i + 1}</span>
                {ph}
              </li>
            ))}
          </ol>
        </div>

        <div className="about__copy">
          <p className="label">
            <span className="accent">05</span> — About Me
          </p>
          <h2 id="about-title">{about.lead}</h2>
          {about.paragraphs.map((p) => (
            <p key={p.slice(0, 24)} className="about__p" data-reveal>
              {p}
            </p>
          ))}
          <dl className="about__principles">
            {about.principles.map((pr) => (
              <div key={pr.k} data-reveal>
                <dt>{pr.k}</dt>
                <dd>{pr.v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  )
}
