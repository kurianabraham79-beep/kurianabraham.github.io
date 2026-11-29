import { useEffect, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { flowFragment, flowVertex } from '../../shaders/globe'
import { frameState } from '../../store/useAppStore'

/** Tilted orbital paths with tick marks and travelling highlights. */
function ring(radius: number, segments: number, lineIndex: number, squash = 1) {
  const pos: number[] = []
  const t: number[] = []
  const line: number[] = []
  for (let i = 0; i < segments; i++) {
    const a0 = (i / segments) * Math.PI * 2
    const a1 = ((i + 1) / segments) * Math.PI * 2
    pos.push(Math.cos(a0) * radius, 0, Math.sin(a0) * radius * squash, Math.cos(a1) * radius, 0, Math.sin(a1) * radius * squash)
    t.push(i / segments, (i + 1) / segments)
    line.push(lineIndex, lineIndex)
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('aT', new THREE.Float32BufferAttribute(t, 1))
  g.setAttribute('aLine', new THREE.Float32BufferAttribute(line, 1))
  return g
}

function ticks(radius: number, count: number) {
  const pos: number[] = []
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2
    const len = i % 10 === 0 ? 0.07 : 0.03
    pos.push(Math.cos(a) * radius, 0, Math.sin(a) * radius, Math.cos(a) * (radius + len), 0, Math.sin(a) * (radius + len))
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  return g
}

export function OrbitRings() {
  const geoA = useMemo(() => ring(1.42, 256, 1), [])
  const geoB = useMemo(() => ring(1.24, 256, 2), [])
  const geoTicks = useMemo(() => ticks(1.47, 160), [])

  const mat = useMemo(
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
          uBase: { value: 0.12 },
          uSpeed: { value: 0.035 },
          uOcclude: { value: 0 },
        },
      }),
    [],
  )
  const tickMat = useMemo(
    () => new THREE.LineBasicMaterial({ color: '#9ca8b3', transparent: true, opacity: 0, depthWrite: false }),
    [],
  )

  useEffect(
    () => () => {
      ;[geoA, geoB, geoTicks].forEach((g) => g.dispose())
      mat.dispose()
      tickMat.dispose()
    },
    [geoA, geoB, geoTicks, mat, tickMat],
  )

  useFrame((state) => {
    mat.uniforms.uTime.value = state.clock.elapsedTime
    const r = THREE.MathUtils.smoothstep(frameState.assemble, 0.55, 1)
    mat.uniforms.uReveal.value = r
    tickMat.opacity = 0.16 * r
  })

  return (
    <group>
      <group rotation={[0.3, 0, -0.16]}>
        <lineSegments geometry={geoA} material={mat} />
        <lineSegments geometry={geoTicks} material={tickMat} />
      </group>
      <group rotation={[0.62, 0.1, 0.2]}>
        <lineSegments geometry={geoB} material={mat} />
      </group>
    </group>
  )
}
