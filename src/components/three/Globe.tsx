import { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber'
import * as THREE from 'three'
import { globeNodes, identity } from '../../data/site.config'
import {
  atmosphereFragment,
  atmosphereVertex,
  coreFragment,
  flowFragment,
  flowVertex,
  globeVertex,
  pointFragment,
} from '../../shaders/globe'
import { frameState, useAppStore } from '../../store/useAppStore'
import { qualitySettings } from '../../utils/device'
import { fibonacciSphere, hash, isLand, latLonToVec, rotationToFaceLon } from '../../utils/geo'
import { Markers } from './Markers'
import { OrbitRings } from './OrbitRings'

const LIGHT_DIR = new THREE.Vector3(-0.85, 0.75, 0.55)
const BASE = identity.coordinates

/* ── Geometry builders (pure, memoised) ─────────────────────────────────────── */

const yieldToMain = () => new Promise<void>((r) => setTimeout(r, 0))

/**
 * Builds the particle cloud in time slices (yielding to the browser every few
 * thousand samples) so it never blocks input or the first paint.
 */
async function buildGlobePoints(landSamples: number, oceanSamples: number, cancelled: () => boolean) {
  const pos: number[] = []
  const scatter: number[] = []
  const seed: number[] = []
  const kind: number[] = []

  const push = (x: number, y: number, z: number, isLandPt: boolean, i: number) => {
    pos.push(x, y, z)
    // start positions: a loose cloud around the sphere, some far off-screen
    const r = 1.6 + hash(i * 3.1) * 3.2
    const th = hash(i * 1.7) * Math.PI * 2
    const ph = Math.acos(2 * hash(i * 2.3) - 1)
    scatter.push(r * Math.sin(ph) * Math.cos(th), r * Math.cos(ph) * 0.7, r * Math.sin(ph) * Math.sin(th))
    seed.push(hash(i * 0.37 + (isLandPt ? 0 : 99)))
    kind.push(isLandPt ? 1 : 0)
  }

  let i = 0
  let n = 0
  for (const p of fibonacciSphere(landSamples)) {
    if (++n % 6000 === 0) {
      await yieldToMain()
      if (cancelled()) return null
    }
    if (!isLand(p.lat, p.lon)) continue
    // tangential jitter (~0.25°) breaks the moiré of the Fibonacci lattice
    const j = 0.0045
    const x = p.x + (hash(i * 4.13) - 0.5) * j
    const y = p.y + (hash(i * 5.71) - 0.5) * j
    const z = p.z + (hash(i * 6.29) - 0.5) * j
    const l = Math.hypot(x, y, z)
    push(x / l, y / l, z / l, true, i++)
  }
  // sparse ocean lattice gives the sphere its body without competing with land
  for (const p of fibonacciSphere(oceanSamples)) {
    if (!isLand(p.lat, p.lon)) push(p.x, p.y, p.z, false, i++)
  }

  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('aScatter', new THREE.Float32BufferAttribute(scatter, 3))
  g.setAttribute('aSeed', new THREE.Float32BufferAttribute(seed, 1))
  g.setAttribute('aKind', new THREE.Float32BufferAttribute(kind, 1))
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 6)
  return g
}

export function arcCurve(a: THREE.Vector3, b: THREE.Vector3) {
  const dist = a.distanceTo(b)
  const lift = 1 + 0.06 + dist * 0.42
  const c1 = a.clone().lerp(b, 0.25).normalize().multiplyScalar(lift)
  const c2 = a.clone().lerp(b, 0.75).normalize().multiplyScalar(lift)
  return new THREE.CubicBezierCurve3(a, c1, c2, b)
}

function buildArcs() {
  const base = new THREE.Vector3(...latLonToVec(BASE.lat, BASE.lon, 1.003))
  const pairs: [THREE.Vector3, THREE.Vector3][] = globeNodes.map((n) => [
    base,
    new THREE.Vector3(...latLonToVec(n.lat, n.lon, 1.003)),
  ])
  // a few secondary illustrative links between other nodes
  const byName = (name: string) => {
    const n = globeNodes.find((g) => g.name === name)!
    return new THREE.Vector3(...latLonToVec(n.lat, n.lon, 1.003))
  }
  pairs.push([byName('Singapore'), byName('Sydney')], [byName('Tokyo'), byName('Singapore')])

  const curves = pairs.map(([a, b]) => arcCurve(a, b))
  const SEG = 72
  const pos: number[] = []
  const t: number[] = []
  const line: number[] = []
  curves.forEach((c, li) => {
    const pts = c.getPoints(SEG)
    for (let s = 0; s < SEG; s++) {
      const p0 = pts[s]
      const p1 = pts[s + 1]
      pos.push(p0.x, p0.y, p0.z, p1.x, p1.y, p1.z)
      t.push(s / SEG, (s + 1) / SEG)
      line.push(li, li)
    }
  })
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('aT', new THREE.Float32BufferAttribute(t, 1))
  g.setAttribute('aLine', new THREE.Float32BufferAttribute(line, 1))
  return { geometry: g, curves }
}

function buildGraticule() {
  const pos: number[] = []
  const r = 1.002
  const step = 4
  for (let lat = -60; lat <= 60; lat += 30) {
    for (let lon = -180; lon < 180; lon += step) {
      pos.push(...latLonToVec(lat, lon, r), ...latLonToVec(lat, lon + step, r))
    }
  }
  for (let lon = -180; lon < 180; lon += 30) {
    for (let lat = -84; lat < 84; lat += step) {
      pos.push(...latLonToVec(lat, lon, r), ...latLonToVec(lat + step, lon, r))
    }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  return g
}

/* ── Component ──────────────────────────────────────────────────────────────── */

export type GlobeLayout = { x: number; y: number; scale: number }

export function Globe({ layout, onPointsReady }: { layout: GlobeLayout; onPointsReady?: () => void }) {
  const quality = useAppStore((s) => s.quality)
  const reducedMotion = useAppStore((s) => s.reducedMotion)
  const gl = useThree((s) => s.gl)

  const outer = useRef<THREE.Group>(null!)
  const spin = useRef<THREE.Group>(null!)
  const packetsRef = useRef<THREE.Points>(null!)

  const q = qualitySettings[quality]
  const [globeGeo, setGlobeGeo] = useState<THREE.BufferGeometry | null>(null)
  const readyRef = useRef(onPointsReady)
  useEffect(() => {
    readyRef.current = onPointsReady
  }, [onPointsReady])
  useEffect(() => {
    let stop = false
    buildGlobePoints(q.landSamples, q.oceanSamples, () => stop).then((g) => {
      if (!g) return
      if (stop) return g.dispose()
      setGlobeGeo(g)
      readyRef.current?.()
      readyRef.current = undefined
    })
    return () => {
      stop = true
    }
  }, [q.landSamples, q.oceanSamples])
  // dispose each point cloud when it is replaced (quality change) or unmounted
  useEffect(() => () => globeGeo?.dispose(), [globeGeo])
  const arcs = useMemo(() => buildArcs(), [])
  const graticule = useMemo(() => buildGraticule(), [])
  const sphereGeo = useMemo(() => new THREE.SphereGeometry(1, 64, 64), [])

  const focus = useMemo(() => new THREE.Vector3(...latLonToVec(BASE.lat, BASE.lon, 1)), [])

  const globeMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: globeVertex,
        fragmentShader: pointFragment,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: {
          uTime: { value: 0 },
          uAssemble: { value: 0 },
          uPixelRatio: { value: 1 },
          uSize: { value: quality === 'high' ? 1.55 : 1.9 },
          uLightDir: { value: LIGHT_DIR },
          uFocus: { value: focus },
        },
      }),
    [focus, quality],
  )

  const coreMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: atmosphereVertex,
        fragmentShader: coreFragment,
        transparent: true,
        uniforms: { uLightDir: { value: LIGHT_DIR }, uOpacity: { value: 0 } },
      }),
    [],
  )

  const atmoMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: atmosphereVertex,
        fragmentShader: atmosphereFragment,
        transparent: true,
        depthWrite: false,
        side: THREE.BackSide,
        blending: THREE.AdditiveBlending,
        uniforms: { uLightDir: { value: LIGHT_DIR }, uIntensity: { value: 0 } },
      }),
    [],
  )

  const arcMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: flowVertex,
        fragmentShader: flowFragment,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: {
          uTime: { value: 0 },
          uReveal: { value: 0 },
          uBase: { value: 0.38 },
          uSpeed: { value: 0.16 },
          uOcclude: { value: 0 },
        },
      }),
    [],
  )

  const gratMat = useMemo(
    () =>
      new THREE.LineBasicMaterial({
        color: new THREE.Color('#38d9f5'),
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    [],
  )

  // moving packet heads (one per arc), positions updated on the CPU — only ~13 points
  const packetGeo = useMemo(() => {
    const g = new THREE.BufferGeometry()
    const n = arcs.curves.length
    g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3))
    const colors = new Float32Array(n * 3)
    const amber = new THREE.Color('#ffc477')
    const cyan = new THREE.Color('#7fe9fb')
    for (let i = 0; i < n; i++) (i % 2 ? amber : cyan).toArray(colors, i * 3)
    g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
    return g
  }, [arcs])

  const packetMat = useMemo(
    () =>
      new THREE.PointsMaterial({
        size: 0.045,
        vertexColors: true,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        map: makeDotTexture(),
      }),
    [],
  )

  useEffect(
    () => () => {
      ;[arcs.geometry, graticule, sphereGeo, packetGeo].forEach((g) => g.dispose())
      ;[globeMat, coreMat, atmoMat, arcMat, gratMat].forEach((m) => m.dispose())
      packetMat.map?.dispose()
      packetMat.dispose()
    },
    [arcs, graticule, sphereGeo, packetGeo, globeMat, coreMat, atmoMat, arcMat, gratMat, packetMat],
  )

  /* ── Interaction: drag to rotate with inertia ─────────────────────────────── */
  const drag = useRef({ active: false, x: 0, y: 0, vx: 0, vy: 0, tilt: 0 })
  useEffect(() => {
    const el = gl.domElement
    const move = (e: PointerEvent) => {
      const d = drag.current
      if (!d.active) return
      const dx = e.clientX - d.x
      const dy = e.clientY - d.y
      d.x = e.clientX
      d.y = e.clientY
      d.vx = dx * 0.0055
      d.vy = dy * 0.0035
      spin.current.rotation.y += d.vx
      d.tilt = THREE.MathUtils.clamp(d.tilt + d.vy, -0.45, 0.45)
    }
    const up = () => {
      drag.current.active = false
      el.style.cursor = ''
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', up)
    return () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', up)
    }
  }, [gl])

  const onDown = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation()
    const d = drag.current
    d.active = true
    d.x = e.nativeEvent.clientX
    d.y = e.nativeEvent.clientY
    gl.domElement.style.cursor = 'grabbing'
  }

  const tmp = useMemo(() => new THREE.Vector3(), [])

  useFrame((state, dt) => {
    const t = state.clock.elapsedTime
    const delta = Math.min(dt, 0.05)
    const a = frameState.assemble

    globeMat.uniforms.uTime.value = t
    globeMat.uniforms.uAssemble.value = a
    globeMat.uniforms.uPixelRatio.value = state.gl.getPixelRatio()
    arcMat.uniforms.uTime.value = t
    arcMat.uniforms.uReveal.value = THREE.MathUtils.smoothstep(a, 0.7, 1.0)
    atmoMat.uniforms.uIntensity.value = 0.85 * THREE.MathUtils.smoothstep(a, 0.4, 1.0)
    gratMat.opacity = 0.05 * THREE.MathUtils.smoothstep(a, 0.6, 1.0)
    coreMat.uniforms.uOpacity.value = THREE.MathUtils.smoothstep(a, 0.3, 0.9)

    // rotation: inertia after drag, otherwise a slow idle spin
    const d = drag.current
    if (!d.active) {
      const idle = reducedMotion ? 0 : 0.045 * delta
      d.vx = THREE.MathUtils.lerp(d.vx, idle, 1 - Math.exp(-delta * 1.6))
      spin.current.rotation.y += d.vx
      d.tilt = THREE.MathUtils.lerp(d.tilt, 0, 1 - Math.exp(-delta * 0.8))
    }

    // layout + scroll-driven drift
    const hp = frameState.heroProgress
    const g = outer.current
    g.position.x = THREE.MathUtils.lerp(g.position.x, layout.x, 0.08)
    g.position.y = THREE.MathUtils.lerp(g.position.y, layout.y + hp * 0.9, 0.08)
    const s = layout.scale * (1 + hp * 0.18)
    g.scale.setScalar(THREE.MathUtils.lerp(g.scale.x, s, 0.08))
    g.rotation.x = 0.28 + d.tilt + hp * 0.25
    g.rotation.z = -0.08

    // packet heads follow the same timing as the shader
    const attr = packetsRef.current.geometry.attributes.position as THREE.BufferAttribute
    const speed = arcMat.uniforms.uSpeed.value
    arcs.curves.forEach((c, i) => {
      const seed = fract(Math.sin(i * 91.7) * 4375.85)
      const head = fract(t * speed * (0.6 + seed * 0.8) + seed)
      const visible = a > 0.95 && head > 0.04 && head < 0.96
      if (visible) c.getPoint(head, tmp)
      else tmp.set(0, 0, 0)
      attr.setXYZ(i, tmp.x, tmp.y, tmp.z)
    })
    attr.needsUpdate = true
  })

  return (
    <group ref={outer} position={[layout.x, layout.y, 0]} scale={layout.scale}>
      <group ref={spin} rotation={[0, rotationToFaceLon(BASE.lon + 8), 0]}>
        <mesh geometry={sphereGeo} material={coreMat} scale={0.985} renderOrder={0} />
        <lineSegments geometry={graticule} material={gratMat} renderOrder={1} />
        {globeGeo && <points geometry={globeGeo} material={globeMat} renderOrder={2} frustumCulled={false} />}
        <lineSegments geometry={arcs.geometry} material={arcMat} renderOrder={3} />
        <points ref={packetsRef} geometry={packetGeo} material={packetMat} renderOrder={4} frustumCulled={false} />
        <Markers />
        {/* invisible hit target for drag-to-rotate */}
        <mesh
          geometry={sphereGeo}
          scale={1.04}
          onPointerDown={onDown}
          onPointerOver={() => (gl.domElement.style.cursor = 'grab')}
          onPointerOut={() => !drag.current.active && (gl.domElement.style.cursor = '')}
        >
          <meshBasicMaterial visible={false} />
        </mesh>
      </group>
      <mesh geometry={sphereGeo} material={atmoMat} scale={1.11} renderOrder={5} />
      <OrbitRings />
    </group>
  )
}

function fract(x: number) {
  return x - Math.floor(x)
}

let dotTexture: THREE.Texture | null = null
export function makeDotTexture() {
  if (dotTexture) return dotTexture.clone()
  const c = document.createElement('canvas')
  c.width = c.height = 64
  const ctx = c.getContext('2d')!
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32)
  g.addColorStop(0, 'rgba(255,255,255,1)')
  g.addColorStop(0.25, 'rgba(255,255,255,0.8)')
  g.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 64, 64)
  dotTexture = new THREE.CanvasTexture(c)
  return dotTexture.clone()
}
