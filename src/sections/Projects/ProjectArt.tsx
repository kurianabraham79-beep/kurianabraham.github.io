import { memo, useId, useMemo } from 'react'
import type { Project } from '../../data/site.config'
import { hash } from '../../utils/hash'

/**
 * Original, generative artwork per project — data-inspired, deterministic,
 * pure SVG (crisp at any size, tiny payload). Not screenshots of real work.
 */
export const ProjectArt = memo(function ProjectArt({ kind, className = '' }: { kind: Project['artwork']; className?: string }) {
  const uid = useId().replace(/:/g, '')
  return (
    <svg
      className={`project-art project-art--${kind} ${className}`}
      viewBox="0 0 800 560"
      role="img"
      aria-label={`${kind} abstract artwork`}
    >
      <defs>
        <linearGradient id={`fade-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0b1218" />
          <stop offset="1" stopColor="#05090d" />
        </linearGradient>
        <pattern id={`dots-${uid}`} width="16" height="16" patternUnits="userSpaceOnUse">
          <circle cx="1" cy="1" r="0.8" fill="rgba(255,255,255,0.08)" />
        </pattern>
      </defs>
      <rect width="800" height="560" fill={`url(#fade-${uid})`} />
      <rect width="800" height="560" fill={`url(#dots-${uid})`} />
      {kind === 'revenue' && <Revenue />}
      {kind === 'commercial' && <Commercial />}
      {kind === 'claims' && <Claims />}
      {kind === 'pipeline' && <PipelineArt />}
    </svg>
  )
})

function Revenue() {
  const bands = useMemo(() => {
    const N = 40
    const layers = [0, 1, 2, 3]
    const base = Array.from({ length: N }, () => 470)
    return layers.map((l) => {
      const pts = Array.from({ length: N }, (_, i) => {
        const x = 60 + (i / (N - 1)) * 680
        const v = 18 + 30 * hash(i * 0.3 + l * 9) + 22 * Math.sin(i / 5 + l) + i * (l === 3 ? 1.6 : 0.8)
        base[i] -= Math.max(8, v)
        return [x, base[i]] as const
      })
      return pts
    })
  }, [])
  const colors = ['rgba(56,217,245,0.03)', 'rgba(56,217,245,0.055)', 'rgba(255,173,66,0.035)', 'rgba(255,173,66,0.07)']
  const strokes = ['rgba(56,217,245,0.35)', 'rgba(56,217,245,0.55)', 'rgba(255,173,66,0.35)']
  return (
    <g>
      {[0, 1, 2, 3, 4].map((i) => (
        <line key={i} x1="60" x2="740" y1={110 + i * 90} y2={110 + i * 90} stroke="rgba(255,255,255,0.06)" />
      ))}
      {bands.map((pts, li) => {
        const prev = li === 0 ? pts.map(([x]) => [x, 470] as const) : bands[li - 1]
        const d =
          `M${pts.map(([x, y]) => `${x},${y}`).join(' L')} ` +
          `L${[...prev]
            .reverse()
            .map(([x, y]) => `${x},${y}`)
            .join(' L')} Z`
        return (
          <g key={li}>
            <path d={d} fill={colors[li]} />
            {li < 3 && (
              <path d={`M${pts.map(([x, y]) => `${x},${y}`).join(' L')}`} fill="none" stroke={strokes[li]} strokeWidth="1" />
            )}
          </g>
        )
      })}
      <path
        d={`M${bands[3].map(([x, y]) => `${x},${y}`).join(' L')}`}
        fill="none"
        stroke="#ffad42"
        strokeWidth="1.5"
        className="art-draw"
      />
      <line x1="540" x2="540" y1="80" y2="470" stroke="rgba(255,173,66,0.5)" strokeDasharray="3 5" />
      <circle cx="540" cy={bands[3][Math.round((480 / 680) * 39)][1]} r="5" fill="#ffad42" className="art-pulse" />
      {Array.from({ length: 12 }, (_, i) => (
        <line
          key={i}
          x1={60 + i * 61.8}
          x2={60 + i * 61.8}
          y1="478"
          y2={i % 3 === 0 ? 490 : 484}
          stroke="rgba(255,255,255,0.25)"
        />
      ))}
      <text x="60" y="64" className="art-label">
        REVENUE · INDEXED
      </text>
      <text x="740" y="64" textAnchor="end" className="art-label art-label--accent">
        PRODUCT MIX
      </text>
    </g>
  )
}

function Commercial() {
  const pts = useMemo(
    () =>
      Array.from({ length: 70 }, (_, i) => ({
        x: 90 + hash(i * 1.7) * 620,
        y: 90 + hash(i * 2.9 + 4) * 380,
        r: 3 + hash(i * 5.1) * 16,
        hot: hash(i * 7.7) > 0.86,
      })),
    [],
  )
  return (
    <g>
      <line x1="400" x2="400" y1="70" y2="490" stroke="rgba(255,255,255,0.12)" />
      <line x1="70" x2="730" y1="280" y2="280" stroke="rgba(255,255,255,0.12)" />
      <circle cx="400" cy="280" r="190" fill="none" stroke="rgba(56,217,245,0.12)" strokeDasharray="2 6" />
      <circle cx="400" cy="280" r="110" fill="none" stroke="rgba(56,217,245,0.18)" strokeDasharray="2 6" />
      {pts.map((p, i) => (
        <circle
          key={i}
          cx={p.x}
          cy={p.y}
          r={p.r}
          fill={p.hot ? 'rgba(255,173,66,0.25)' : 'rgba(56,217,245,0.08)'}
          stroke={p.hot ? '#ffad42' : 'rgba(56,217,245,0.55)'}
          strokeWidth="1"
          className={p.hot ? 'art-pulse' : undefined}
          style={p.hot ? { animationDelay: `${(i % 5) * 0.4}s` } : undefined}
        />
      ))}
      <text x="80" y="64" className="art-label">
        SEGMENT · REGION · PRODUCT
      </text>
      <text x="720" y="520" textAnchor="end" className="art-label art-label--cyan">
        ONE DEFINITION PER KPI
      </text>
    </g>
  )
}

/** Revenue-cycle ribbons: claims narrowing from submitted → adjudicated → paid, with the gap highlighted. */
function Claims() {
  const stages = [
    { x: 90, h: 300, label: 'SUBMITTED' },
    { x: 330, h: 250, label: 'ADJUDICATED' },
    { x: 570, h: 180, label: 'PAID' },
  ]
  const cy = 270
  const w = 140
  return (
    <g>
      {stages.slice(0, -1).map((s, i) => {
        const n = stages[i + 1]
        const x1 = s.x + w
        const x2 = n.x
        const mx = (x1 + x2) / 2
        return (
          <g key={s.label}>
            <path
              d={`M${x1},${cy - s.h / 2} C${mx},${cy - s.h / 2} ${mx},${cy - n.h / 2} ${x2},${cy - n.h / 2} L${x2},${cy + n.h / 2} C${mx},${cy + n.h / 2} ${mx},${cy + s.h / 2} ${x1},${cy + s.h / 2} Z`}
              fill="rgba(56,217,245,0.06)"
              stroke="rgba(56,217,245,0.35)"
            />
            {/* the leak: claims that don't make it to the next stage */}
            <path
              d={`M${x1},${cy + s.h / 2 - 6} C${mx},${cy + s.h / 2} ${mx + 10},${cy + s.h / 2 + 40} ${mx + 40},${cy + s.h / 2 + 70}`}
              fill="none"
              stroke="#ffad42"
              strokeDasharray="3 5"
              className="art-flow"
            />
          </g>
        )
      })}
      {stages.map((s, i) => (
        <g key={s.label}>
          <rect x={s.x} y={cy - s.h / 2} width={w} height={s.h} fill="#05090d" stroke="rgba(255,255,255,0.22)" />
          {Array.from({ length: Math.round(s.h / 14) }, (_, k) => (
            <line
              key={k}
              x1={s.x + 14}
              x2={s.x + 14 + (w - 28) * (0.35 + hash(k * 3.1 + i) * 0.65)}
              y1={cy - s.h / 2 + 12 + k * 14}
              y2={cy - s.h / 2 + 12 + k * 14}
              stroke={i === 2 ? 'rgba(255,173,66,0.55)' : 'rgba(56,217,245,0.4)'}
            />
          ))}
          <text x={s.x} y={cy + s.h / 2 + 26} className="art-label">
            {s.label}
          </text>
        </g>
      ))}
      <text x="60" y="64" className="art-label">
        CLAIMS · REVENUE CYCLE
      </text>
      <text x="740" y="64" textAnchor="end" className="art-label art-label--accent">
        BILLING GAPS
      </text>
    </g>
  )
}

function PipelineArt() {
  const cols = [
    { x: 110, n: 4, label: 'SOURCES' },
    { x: 290, n: 3, label: 'RAW' },
    { x: 450, n: 3, label: 'STAGING' },
    { x: 590, n: 2, label: 'MARTS' },
    { x: 710, n: 1, label: 'BI' },
  ]
  const nodes = cols.map((c) => Array.from({ length: c.n }, (_, i) => ({ x: c.x, y: 280 + (i - (c.n - 1) / 2) * 92 })))
  const edges: [number, number, number, number][] = []
  for (let c = 0; c < nodes.length - 1; c++) {
    nodes[c].forEach((a, i) => {
      const b = nodes[c + 1][i % nodes[c + 1].length]
      edges.push([a.x, a.y, b.x, b.y])
      if (i === 0 && nodes[c + 1].length > 1) {
        const b2 = nodes[c + 1][nodes[c + 1].length - 1]
        edges.push([a.x, a.y, b2.x, b2.y])
      }
    })
  }
  return (
    <g>
      {edges.map(([x1, y1, x2, y2], i) => {
        const mx = (x1 + x2) / 2
        return (
          <g key={i}>
            <path d={`M${x1},${y1} C${mx},${y1} ${mx},${y2} ${x2},${y2}`} fill="none" stroke="rgba(255,255,255,0.12)" />
            <path
              d={`M${x1},${y1} C${mx},${y1} ${mx},${y2} ${x2},${y2}`}
              fill="none"
              stroke={i % 3 === 0 ? '#ffad42' : '#38d9f5'}
              strokeWidth="1.25"
              strokeDasharray="6 120"
              className="art-flow"
              style={{ animationDelay: `${(i % 6) * -0.5}s` }}
            />
          </g>
        )
      })}
      {nodes.flat().map((n, i) => (
        <g key={i} transform={`translate(${n.x},${n.y})`}>
          <rect x="-18" y="-18" width="36" height="36" rx="2" fill="#05090d" stroke="rgba(255,255,255,0.3)" />
          <rect
            x="-4"
            y="-4"
            width="8"
            height="8"
            fill={n.x > 650 ? '#ffad42' : n.x > 500 ? '#38d9f5' : 'rgba(255,255,255,0.4)'}
          />
        </g>
      ))}
      {cols.map((c) => (
        <text key={c.label} x={c.x} y="500" textAnchor="middle" className="art-label">
          {c.label}
        </text>
      ))}
      {[370, 520].map((x) => (
        <g key={x} transform={`translate(${x},110)`}>
          <path d="M0,-12 L10,-7 L10,2 C10,8 5,12 0,14 C-5,12 -10,8 -10,2 L-10,-7 Z" fill="none" stroke="#ffad42" />
          <text y="34" textAnchor="middle" className="art-label art-label--accent">
            GATE
          </text>
        </g>
      ))}
      <text x="60" y="64" className="art-label">
        CONCEPT · LAYERED PIPELINE
      </text>
    </g>
  )
}
