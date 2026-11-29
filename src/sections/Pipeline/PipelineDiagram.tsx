import { useEffect, useMemo, useRef } from 'react'
import { pipelineStages, type StageId } from '../../data/site.config'
import { useAppStore } from '../../store/useAppStore'

type Pt = { x: number; y: number }

const PACKETS = 26

function layout(vertical: boolean) {
  if (vertical) {
    const nodes: Pt[] = pipelineStages.map((_, i) => ({ x: 180, y: 170 + i * 175 }))
    return {
      w: 360,
      h: 900,
      nodes,
      sources: [
        { x: 70, y: 36, label: 'API' },
        { x: 180, y: 36, label: 'DB' },
        { x: 290, y: 36, label: 'FILES' },
      ],
      out: { x: 180, y: 860 },
      path: (s: Pt) =>
        `M${s.x},${s.y + 14} C${s.x},${s.y + 70} ${nodes[0].x},${nodes[0].y - 90} ${nodes[0].x},${nodes[0].y} L${180},${860}`,
    }
  }
  const nodes: Pt[] = pipelineStages.map((_, i) => ({ x: 290 + i * 230, y: 190 }))
  return {
    w: 1280,
    h: 380,
    nodes,
    sources: [
      { x: 60, y: 100, label: 'API' },
      { x: 60, y: 190, label: 'DB' },
      { x: 60, y: 280, label: 'FILES' },
    ],
    out: { x: 1220, y: 190 },
    path: (s: Pt) =>
      `M${s.x + 34},${s.y} C${s.x + 130},${s.y} ${nodes[0].x - 130},${nodes[0].y} ${nodes[0].x},${nodes[0].y} L${1220},${190}`,
  }
}

/**
 * SVG pipeline. Packets are moved imperatively each frame (no React renders):
 * grey while raw, cyan once transformed, amber once validated. ~15% of packets
 * are "bad" and are rejected at the Validate stage.
 */
export function PipelineDiagram({
  vertical,
  active,
  onSelect,
}: {
  vertical: boolean
  active: StageId
  onSelect: (id: StageId) => void
}) {
  const reducedMotion = useAppStore((s) => s.reducedMotion)
  const L = useMemo(() => layout(vertical), [vertical])
  const pathRefs = useRef<(SVGPathElement | null)[]>([])
  const dotRefs = useRef<(SVGCircleElement | null)[]>([])
  const svgRef = useRef<SVGSVGElement>(null)
  const activeIndex = pipelineStages.findIndex((s) => s.id === active)

  useEffect(() => {
    const paths = pathRefs.current.filter(Boolean) as SVGPathElement[]
    if (!paths.length) return
    const lengths = paths.map((p) => p.getTotalLength())
    // progress (along path length) where each stage node sits, measured on path 0
    const stageAt = (axis: number) => {
      const p = paths[0]
      const len = lengths[0]
      let lo = 0
      let hi = len
      for (let k = 0; k < 24; k++) {
        const mid = (lo + hi) / 2
        const pt = p.getPointAtLength(mid)
        if ((vertical ? pt.y : pt.x) < axis) lo = mid
        else hi = mid
      }
      return lo / len
    }
    const at = L.nodes.map((n) => stageAt(vertical ? n.y : n.x))

    const packets = Array.from({ length: PACKETS }, (_, i) => ({
      path: i % paths.length,
      s: i / PACKETS,
      speed: 0.055 + ((i * 37) % 11) * 0.003,
      bad: i % 7 === 3,
      jitter: ((i * 53) % 17) / 17 - 0.5,
    }))

    const place = (dt: number) => {
      packets.forEach((pk, i) => {
        const dot = dotRefs.current[i]
        if (!dot) return
        pk.s += pk.speed * dt
        if (pk.s > 1) {
          pk.s -= 1
          pk.path = (pk.path + 1) % paths.length
        }
        const len = lengths[pk.path]
        const pt = paths[pk.path].getPointAtLength(pk.s * len)
        let x = pt.x
        let y = pt.y
        let opacity = 1
        let fill = '#9ca8b3'
        let r = 3
        // raw data is noisy until transformed
        if (pk.s < at[1]) {
          const amp = 7 * (1 - Math.min(1, pk.s / at[1]))
          if (vertical) x += pk.jitter * amp * 2
          else y += pk.jitter * amp * 2
        }
        if (pk.s >= at[1]) fill = '#38d9f5'
        if (pk.s >= at[2]) {
          if (pk.bad) {
            const fall = (pk.s - at[2]) * 900
            if (vertical) x += fall
            else y += fall
            opacity = Math.max(0, 1 - (pk.s - at[2]) * 14)
            fill = '#5f6b76'
          } else {
            fill = '#ffad42'
            r = 3.4
          }
        }
        if (pk.s < 0.02) opacity *= pk.s / 0.02
        dot.setAttribute('cx', x.toFixed(1))
        dot.setAttribute('cy', y.toFixed(1))
        dot.setAttribute('r', String(r))
        dot.setAttribute('fill', fill)
        dot.setAttribute('opacity', opacity.toFixed(2))
      })
    }

    if (reducedMotion) {
      place(0)
      return
    }

    let raf = 0
    let last = performance.now()
    let running = false
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      place(dt)
      raf = requestAnimationFrame(loop)
    }
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !running) {
        running = true
        last = performance.now()
        raf = requestAnimationFrame(loop)
      } else if (!e.isIntersecting && running) {
        running = false
        cancelAnimationFrame(raf)
      }
    })
    if (svgRef.current) io.observe(svgRef.current)
    return () => {
      io.disconnect()
      cancelAnimationFrame(raf)
    }
  }, [L, vertical, reducedMotion])

  const progressLen = (() => {
    // fraction of main line lit up to the active node
    const a = L.nodes[0]
    const b = L.out
    const n = L.nodes[activeIndex]
    return vertical ? (n.y - a.y) / (b.y - a.y) : (n.x - a.x) / (b.x - a.x)
  })()

  return (
    <svg
      ref={svgRef}
      className={`pipe-svg${vertical ? ' is-vertical' : ''}`}
      viewBox={`0 0 ${L.w} ${L.h}`}
      role="group"
      aria-label="Animated data pipeline: sources flow through Ingest, Transform, Validate and Report"
    >
      <defs>
        <linearGradient id="pipe-lit" x1="0" y1="0" x2={vertical ? '0' : '1'} y2={vertical ? '1' : '0'}>
          <stop offset="0" stopColor="#38d9f5" />
          <stop offset="1" stopColor="#ffad42" />
        </linearGradient>
        <radialGradient id="node-glow">
          <stop offset="0" stopColor="rgba(255,173,66,0.25)" />
          <stop offset="1" stopColor="rgba(255,173,66,0)" />
        </radialGradient>
      </defs>

      {/* source tracks */}
      {L.sources.map((s, i) => (
        <path key={s.label} ref={(el) => void (pathRefs.current[i] = el)} d={L.path(s)} className="pipe-track" />
      ))}
      {/* lit progress along the main line */}
      <line
        x1={L.nodes[0].x}
        y1={L.nodes[0].y}
        x2={vertical ? L.nodes[0].x : L.nodes[0].x + (L.out.x - L.nodes[0].x) * progressLen}
        y2={vertical ? L.nodes[0].y + (L.out.y - L.nodes[0].y) * progressLen : L.nodes[0].y}
        className="pipe-lit"
        stroke="url(#pipe-lit)"
      />

      {/* sources */}
      {L.sources.map((s) => (
        <g key={s.label} transform={`translate(${s.x},${s.y})`} className="pipe-source">
          <rect x={-30} y={-13} width={60} height={26} rx={2} />
          <text textAnchor="middle" dy="4">
            {s.label}
          </text>
        </g>
      ))}

      {/* output */}
      <g transform={`translate(${L.out.x},${L.out.y})`} className="pipe-out">
        <circle r={vertical ? 9 : 12} />
        <text textAnchor="middle" dy={vertical ? 30 : 40}>
          INSIGHT
        </text>
      </g>

      {/* packets */}
      <g className="pipe-packets">
        {Array.from({ length: PACKETS }, (_, i) => (
          <circle key={i} ref={(el) => void (dotRefs.current[i] = el)} r={3} cx={-20} cy={-20} />
        ))}
      </g>

      {/* stage nodes */}
      {pipelineStages.map((s, i) => {
        const n = L.nodes[i]
        const isActive = s.id === active
        const done = i < activeIndex
        return (
          <g
            key={s.id}
            transform={`translate(${n.x},${n.y})`}
            className={`pipe-node pipe-node--${s.id}${isActive ? ' is-active' : ''}${done ? ' is-done' : ''}`}
            onClick={() => onSelect(s.id)}
            aria-hidden="true"
          >
            <circle r={78} fill="url(#node-glow)" className="pipe-node__glow" />
            <circle r={vertical ? 44 : 52} className="pipe-node__ring" />
            <circle r={vertical ? 44 : 52} className="pipe-node__orbit" />
            <StageGlyph id={s.id} />
            <text className="pipe-node__index" textAnchor="middle" y={vertical ? -58 : -74}>
              {s.index}
            </text>
            <text className="pipe-node__name" textAnchor="middle" y={vertical ? 68 : 86}>
              {s.name.toUpperCase()}
            </text>
            {!vertical && (
              <text className="pipe-node__caption" textAnchor="middle" y={106}>
                {s.caption.toUpperCase()}
              </text>
            )}
          </g>
        )
      })}
    </svg>
  )
}

/** Small per-stage animated glyphs drawn inside each node. */
function StageGlyph({ id }: { id: StageId }) {
  switch (id) {
    case 'ingest':
      return (
        <g className="glyph glyph--ingest">
          {[-12, 0, 12].map((y, i) => (
            <path key={y} d={`M-20,${y} Q-4,${y} 14,0`} style={{ animationDelay: `${i * 0.2}s` }} />
          ))}
          <circle cx={16} cy={0} r={3.5} />
        </g>
      )
    case 'transform':
      return (
        <g className="glyph glyph--transform">
          {[0, 1, 2].map((r) =>
            [0, 1, 2].map((c) => (
              <rect
                key={`${r}${c}`}
                x={-17 + c * 12}
                y={-17 + r * 12}
                width={10}
                height={10}
                style={{ animationDelay: `${(r + c) * 0.12}s` }}
              />
            )),
          )}
        </g>
      )
    case 'validate':
      return (
        <g className="glyph glyph--validate">
          <path d="M0,-20 L16,-13 L16,2 C16,12 8,18 0,21 C-8,18 -16,12 -16,2 L-16,-13 Z" />
          <path className="glyph__check" d="M-7,0 L-1,6 L8,-6" />
        </g>
      )
    case 'report':
      return (
        <g className="glyph glyph--report">
          {[10, 18, 26].map((h, i) => (
            <rect key={h} x={-15 + i * 11} y={14 - h} width={7} height={h} style={{ animationDelay: `${i * 0.15}s` }} />
          ))}
          <path d="M-18,15 L18,15" />
        </g>
      )
  }
}
