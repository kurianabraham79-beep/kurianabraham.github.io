import { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { globeNodes, identity } from '../../data/site.config'
import { pulseFragment, pulseVertex } from '../../shaders/globe'
import { frameState } from '../../store/useAppStore'
import { latLonToVec } from '../../utils/geo'
import { overlay } from './overlay'

const Z = new THREE.Vector3(0, 0, 1)

export function Markers() {
  const base = useMemo(() => new THREE.Vector3(...latLonToVec(identity.coordinates.lat, identity.coordinates.lon, 1.004)), [])
  const baseQuat = useMemo(() => new THREE.Quaternion().setFromUnitVectors(Z, base.clone().normalize()), [base])
  const nodes = useMemo(() => globeNodes.map((n) => ({ ...n, pos: new THREE.Vector3(...latLonToVec(n.lat, n.lon, 1.004)) })), [])

  const pulseMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: pulseVertex,
        fragmentShader: pulseFragment,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: { uTime: { value: 0 }, uColor: { value: new THREE.Color('#ffad42') }, uOpacity: { value: 0 } },
      }),
    [],
  )
  const planeGeo = useMemo(() => new THREE.PlaneGeometry(0.2, 0.2), [])
  const dotGeo = useMemo(() => new THREE.SphereGeometry(0.0105, 10, 10), [])
  const haloGeo = useMemo(() => new THREE.SphereGeometry(0.028, 12, 12), [])
  const hitGeo = useMemo(() => new THREE.SphereGeometry(0.05, 8, 8), [])
  const dotMat = useMemo(() => new THREE.MeshBasicMaterial({ color: '#9feffd', transparent: true, opacity: 0 }), [])
  const hitMat = useMemo(() => new THREE.MeshBasicMaterial({ visible: false }), [])
  const haloMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: '#38d9f5',
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    [],
  )

  useEffect(
    () => () => {
      ;[planeGeo, dotGeo, hitGeo, haloGeo].forEach((g) => g.dispose())
      ;[pulseMat, dotMat, hitMat, haloMat].forEach((m) => m.dispose())
    },
    [planeGeo, dotGeo, hitGeo, haloGeo, pulseMat, dotMat, hitMat, haloMat],
  )

  const group = useRef<THREE.Group>(null!)
  const hovered = useRef<number | null>(null)
  const [baseHover, setBaseHover] = useState(false)
  const v = useMemo(
    () => ({
      c: new THREE.Vector3(),
      w: new THREE.Vector3(),
      n: new THREE.Vector3(),
      s: new THREE.Vector3(),
      cam: new THREE.Vector3(),
    }),
    [],
  )

  /** world position, facing amount and screen position for a local point */
  const probe = (local: THREE.Vector3, camera: THREE.Camera, w: number, h: number) => {
    group.current.getWorldPosition(v.c)
    v.w.copy(local).applyMatrix4(group.current.matrixWorld)
    v.n.copy(v.w).sub(v.c).normalize()
    v.cam.copy(camera.position).sub(v.w).normalize()
    const facing = v.n.dot(v.cam)
    v.s.copy(v.w).project(camera)
    return { facing, x: (v.s.x * 0.5 + 0.5) * w, y: (-v.s.y * 0.5 + 0.5) * h }
  }

  useFrame((state) => {
    pulseMat.uniforms.uTime.value = state.clock.elapsedTime
    const a = THREE.MathUtils.smoothstep(frameState.assemble, 0.75, 1)
    const { width, height } = state.size
    const b = probe(base, state.camera, width, height)
    const vis = THREE.MathUtils.smoothstep(b.facing, 0.05, 0.35) * a
    pulseMat.uniforms.uOpacity.value = vis
    dotMat.opacity = 0.9 * a
    haloMat.opacity = (0.16 + 0.06 * Math.sin(state.clock.elapsedTime * 2)) * a

    const tip = overlay.base
    if (tip) {
      tip.style.transform = `translate3d(${b.x.toFixed(1)}px, ${b.y.toFixed(1)}px, 0)`
      tip.style.opacity = vis.toFixed(3)
      tip.style.visibility = vis < 0.02 ? 'hidden' : 'visible'
    }
    const nt = overlay.node
    if (nt) {
      const i = hovered.current
      if (i === null) {
        nt.style.opacity = '0'
      } else {
        const p = probe(nodes[i].pos, state.camera, width, height)
        nt.style.transform = `translate3d(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px, 0)`
        nt.style.opacity = p.facing > 0.05 ? '1' : '0'
      }
    }
  })

  const setHover = (i: number | null) => {
    hovered.current = i
    if (i !== null && overlay.nodeName) overlay.nodeName.textContent = nodes[i].name
  }

  useEffect(() => {
    overlay.base?.classList.toggle('is-hover', baseHover)
  }, [baseHover])

  return (
    <group ref={group}>
      {/* Bangalore — primary location */}
      <mesh
        geometry={planeGeo}
        material={pulseMat}
        position={base}
        quaternion={baseQuat}
        scale={baseHover ? 1.35 : 1}
        renderOrder={6}
      />
      <mesh
        geometry={hitGeo}
        material={hitMat}
        position={base}
        onPointerOver={(e) => {
          e.stopPropagation()
          setBaseHover(true)
        }}
        onPointerOut={() => setBaseHover(false)}
      />
      {/* Illustrative nodes */}
      {nodes.map((n, i) => (
        <group key={n.name} position={n.pos}>
          <mesh geometry={dotGeo} material={dotMat} />
          <mesh geometry={haloGeo} material={haloMat} />
          <mesh
            geometry={hitGeo}
            material={hitMat}
            onPointerOver={(e) => {
              e.stopPropagation()
              setHover(i)
            }}
            onPointerOut={() => hovered.current === i && setHover(null)}
          />
        </group>
      ))}
    </group>
  )
}
