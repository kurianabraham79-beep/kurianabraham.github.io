import { useMemo, useState } from 'react'
import { AnimatePresence } from 'motion/react'
import * as m from 'motion/react-m'
import { skillCategories } from '../../data/site.config'
import './skills.css'

const SIZE = 640
const C = SIZE / 2
const R = 210

/** Only verified skills are published; categories without any are hidden. */
function visibleSkills() {
  return skillCategories.map((c) => ({ ...c, skills: c.skills.filter((s) => s.verified) })).filter((c) => c.skills.length > 0)
}

export function Skills() {
  const cats = useMemo(visibleSkills, [])
  const [active, setActive] = useState(cats[0]?.id)
  const current = cats.find((c) => c.id === active)
  if (!current) return null

  const nodes = cats.map((c, i) => {
    const a = (i / cats.length) * Math.PI * 2 - Math.PI / 2
    return { ...c, x: C + Math.cos(a) * R, y: C + Math.sin(a) * R, a }
  })

  return (
    <section id="expertise" className="section skills" aria-labelledby="skills-title" data-chapter="expertise">
      <div className="shell">
        <header className="chapter-head">
          <p className="label">
            <span>04</span> — Technical Expertise
          </p>
          <h2 id="skills-title">
            A connected <span className="accent-cyan">toolkit</span>, not a list.
          </h2>
          <p>
            Tools orbit the problems they solve. Select a discipline to see the technologies I work with in that part of the
            stack.
          </p>
        </header>

        <div className="skills__grid">
          <div className="orbit" data-reveal>
            <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="orbit__svg" aria-hidden="true">
              <g className="orbit__rings">
                <circle cx={C} cy={C} r={R} />
                <circle cx={C} cy={C} r={R + 70} className="orbit__ring-outer" />
                <circle cx={C} cy={C} r={90} className="orbit__ring-inner" />
              </g>
              <g className="orbit__spin">
                {Array.from({ length: 72 }, (_, i) => {
                  const a = (i / 72) * Math.PI * 2
                  const r1 = R + 70
                  const r2 = r1 + (i % 6 === 0 ? 10 : 4)
                  return (
                    <line
                      key={i}
                      x1={C + Math.cos(a) * r1}
                      y1={C + Math.sin(a) * r1}
                      x2={C + Math.cos(a) * r2}
                      y2={C + Math.sin(a) * r2}
                    />
                  )
                })}
              </g>
              {nodes.map((n) => {
                const on = n.id === active
                return (
                  <g key={n.id} className={`orbit__node${on ? ' is-active' : ''}`}>
                    <line x1={C} y1={C} x2={n.x} y2={n.y} className="orbit__spoke" />
                    {n.skills.map((s, k) => {
                      const spread = 0.5
                      const sa = n.a + (k - (n.skills.length - 1) / 2) * (spread / Math.max(1, n.skills.length - 1)) * 1.4
                      const sx = C + Math.cos(sa) * (R + 70)
                      const sy = C + Math.sin(sa) * (R + 70)
                      const tx = C + Math.cos(sa) * (R + 94)
                      const ty = C + Math.sin(sa) * (R + 94)
                      const anchor = Math.cos(sa) > 0.25 ? 'start' : Math.cos(sa) < -0.25 ? 'end' : 'middle'
                      return (
                        <g key={s.name}>
                          <line x1={n.x} y1={n.y} x2={sx} y2={sy} className="orbit__twig" />
                          <circle cx={sx} cy={sy} r={on ? 4 : 2.5} className="orbit__leaf" />
                          <text x={tx} y={ty + 4} textAnchor={anchor} className="orbit__leaf-label">
                            {s.name}
                          </text>
                        </g>
                      )
                    })}
                    <circle cx={n.x} cy={n.y} r={on ? 9 : 6} className="orbit__dot" />
                  </g>
                )
              })}
              <circle cx={C} cy={C} r={44} className="orbit__core" />
              <text x={C} y={C + 5} textAnchor="middle" className="orbit__core-text">
                DATA
              </text>
            </svg>
            {/* Accessible, focusable labels positioned over the SVG */}
            {nodes.map((n) => {
              const left = (n.x / SIZE) * 100
              const top = (n.y / SIZE) * 100
              const side = Math.cos(n.a) > 0.2 ? 'right' : Math.cos(n.a) < -0.2 ? 'left' : Math.sin(n.a) < 0 ? 'top' : 'bottom'
              return (
                <button
                  key={n.id}
                  className={`orbit__label orbit__label--${side}${n.id === active ? ' is-active' : ''}`}
                  style={{ left: `${left}%`, top: `${top}%` }}
                  onClick={() => setActive(n.id)}
                  onMouseEnter={() => setActive(n.id)}
                  onFocus={() => setActive(n.id)}
                  aria-pressed={n.id === active}
                  type="button"
                >
                  {n.name}
                </button>
              )
            })}
          </div>

          <div className="skills__panel">
            <AnimatePresence mode="wait">
              <m.div
                key={current.id}
                initial={{ opacity: 0, x: 16 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
              >
                <p className="label">
                  Discipline {String(cats.findIndex((c) => c.id === current.id) + 1).padStart(2, '0')} /{' '}
                  {String(cats.length).padStart(2, '0')}
                </p>
                <h3>{current.name}</h3>
                <p className="skills__note">{current.note}</p>
                <ul className="skills__list">
                  {current.skills.map((s) => (
                    <li key={s.name}>
                      <span className="skills__tick" aria-hidden="true" />
                      {s.name}
                    </li>
                  ))}
                </ul>
              </m.div>
            </AnimatePresence>

            <ol className="skills__index">
              {cats.map((c, i) => (
                <li key={c.id}>
                  <button className={c.id === active ? 'is-active' : ''} onClick={() => setActive(c.id)} type="button">
                    <span className="mono">{String(i + 1).padStart(2, '0')}</span>
                    {c.name}
                  </button>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </section>
  )
}
