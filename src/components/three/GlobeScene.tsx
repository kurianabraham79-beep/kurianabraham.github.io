import { useEffect, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { Database } from 'lucide-react'
import { frameState, useAppStore } from '../../store/useAppStore'
import { qualitySettings } from '../../utils/device'
import { Globe, type GlobeLayout } from './Globe'
import { Terrain } from './Terrain'
import { overlay } from './overlay'

/** Places the globe for the current viewport and drives the pointer/scroll camera. */
function Rig({ onReady }: { onReady: () => void }) {
  const { camera, size } = useThree()
  const reducedMotion = useAppStore((s) => s.reducedMotion)
  const [layout, setLayout] = useState<GlobeLayout>({ x: 1.6, y: 0.3, scale: 1.2 })

  useEffect(() => {
    const cam = camera as THREE.PerspectiveCamera
    const aspect = size.width / size.height
    const visH = 2 * cam.position.z * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2))
    const visW = visH * aspect
    const stacked = size.width < 768 || (size.width < 1024 && size.height > size.width)
    if (stacked) {
      // phones + portrait tablets: globe sits above the copy, centred
      setLayout({ x: 0, y: visH * 0.215, scale: Math.min(0.8, visW * 0.34) })
    } else if (size.width < 1100) {
      setLayout({ x: visW * 0.22, y: visH * 0.1, scale: Math.min(1.0, visW * 0.13) })
    } else {
      setLayout({ x: visW * 0.19, y: visH * 0.085, scale: Math.min(1.18, visH * 0.245) })
    }
  }, [camera, size])

  const look = useRef(new THREE.Vector3())
  useFrame(() => {
    const p = frameState.pointer
    const hp = frameState.heroProgress
    const k = reducedMotion ? 0 : 1
    camera.position.x = THREE.MathUtils.lerp(camera.position.x, p.x * 0.35 * k, 0.04)
    camera.position.y = THREE.MathUtils.lerp(camera.position.y, p.y * 0.22 * k - hp * 0.6, 0.04)
    look.current.set(0, -hp * 0.4, 0)
    camera.lookAt(look.current)
  })

  return (
    <>
      <Globe layout={layout} onPointsReady={onReady} />
      <Terrain
        y={size.width < 768 ? -2.35 : -2.15}
        copyMask={size.width < 1024 && size.height > size.width ? 0 : size.width < 768 ? 0 : 1}
      />
    </>
  )
}

/** Steps quality down if the frame rate stays low (simple adaptive graphics). */
function PerfGuard({ onDecline }: { onDecline: () => void }) {
  const acc = useRef({ t: 0, frames: 0, strikes: 0, warm: 0 })
  useFrame((_, dt) => {
    const a = acc.current
    a.warm += dt
    if (a.warm < 3) return // ignore the intro / shader compile
    a.t += dt
    a.frames++
    if (a.t >= 2) {
      const fps = a.frames / a.t
      a.t = 0
      a.frames = 0
      if (fps < 30 && a.strikes < 2 && document.hasFocus()) {
        a.strikes++
        onDecline()
      }
    }
  })
  return null
}

export default function GlobeScene({ onReady }: { onReady: () => void }) {
  const quality = useAppStore((s) => s.quality)
  const setQuality = useAppStore((s) => s.setQuality)
  const [dpr, setDpr] = useState<number>(() => Math.min(window.devicePixelRatio, qualitySettings[quality].dpr[1]))
  const [frameloop, setFrameloop] = useState<'always' | 'never'>('always')
  const wrap = useRef<HTMLDivElement>(null)

  // Pause rendering entirely when the hero is off-screen or the tab is hidden.
  useEffect(() => {
    const el = wrap.current
    if (!el) return
    let inView = true
    const apply = () => setFrameloop(inView && !document.hidden ? 'always' : 'never')
    const io = new IntersectionObserver(([e]) => {
      inView = e.isIntersecting
      frameState.heroVisible = inView
      apply()
    })
    io.observe(el)
    document.addEventListener('visibilitychange', apply)
    return () => {
      io.disconnect()
      document.removeEventListener('visibilitychange', apply)
    }
  }, [])

  const decline = () => {
    if (useAppStore.getState().qualityLocked) return
    setDpr((d) => Math.max(1, +(d - 0.25).toFixed(2)))
    const q = useAppStore.getState().quality
    if (q === 'high') setQuality('medium')
    else if (q === 'medium') setQuality('low')
  }

  return (
    <div ref={wrap} className="globe-canvas">
      <Canvas
        frameloop={frameloop}
        dpr={dpr}
        camera={{ position: [0, 0, 7.4], fov: 35, near: 0.1, far: 60 }}
        gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
        onCreated={({ gl }) => {
          gl.setClearColor(0x000000, 0)
        }}
        aria-label="Interactive particle globe centred on Bangalore. Drag to rotate."
        role="img"
      >
        <PerfGuard onDecline={decline} />
        <Rig onReady={onReady} />
      </Canvas>

      <div className="globe-tips" aria-hidden="true">
        <div ref={(el) => void (overlay.base = el)} className="globe-tip globe-tip--base" style={{ opacity: 0 }}>
          <span className="globe-tip__icon">
            <Database size={14} strokeWidth={1.5} />
          </span>
          <span className="globe-tip__text">
            <strong>Bangalore</strong>
            <em>— Base</em>
          </span>
        </div>
        <div ref={(el) => void (overlay.node = el)} className="globe-tip globe-tip--node" style={{ opacity: 0 }}>
          <span className="globe-tip__text">
            <strong
              ref={(el) => {
                overlay.nodeName = el
              }}
            />
            <em>Illustrative link</em>
          </span>
        </div>
      </div>
      <p className="sr-only">Bangalore — Base. Other highlighted cities and connecting arcs are illustrative only.</p>
    </div>
  )
}
