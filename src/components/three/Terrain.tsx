import { useEffect, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { pointFragment } from '../../shaders/globe'
import { terrainVertex } from '../../shaders/terrain'
import { frameState, useAppStore } from '../../store/useAppStore'
import { qualitySettings } from '../../utils/device'
import { hash } from '../../utils/geo'

export function Terrain({ y = -2.1, copyMask = 1 }: { y?: number; copyMask?: number }) {
  const quality = useAppStore((s) => s.quality)
  const reducedMotion = useAppStore((s) => s.reducedMotion)
  const [nx, nz] = qualitySettings[quality].terrain

  const geo = useMemo(() => {
    const pos = new Float32Array(nx * nz * 3)
    const seed = new Float32Array(nx * nz)
    const W = 26
    const zNear = 3.2
    const zFar = -9
    let k = 0
    for (let j = 0; j < nz; j++) {
      for (let i = 0; i < nx; i++) {
        const jitter = (hash(k * 1.3) - 0.5) * 0.08
        pos[k * 3] = (i / (nx - 1) - 0.5) * W + jitter
        pos[k * 3 + 1] = 0
        pos[k * 3 + 2] = zFar + (j / (nz - 1)) * (zNear - zFar)
        seed[k] = hash(k * 0.917 + 7.0)
        k++
      }
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1))
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, -3), 20)
    return g
  }, [nx, nz])

  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: terrainVertex,
        fragmentShader: pointFragment,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: {
          uTime: { value: 0 },
          uPixelRatio: { value: 1 },
          uPointer: { value: new THREE.Vector2(0, 0) },
          uPointerStrength: { value: 0 },
          uCopyMask: { value: 1 },
        },
      }),
    [],
  )

  useEffect(
    () => () => {
      geo.dispose()
      mat.dispose()
    },
    [geo, mat],
  )

  useFrame((state, dt) => {
    const u = mat.uniforms
    if (!reducedMotion) u.uTime.value += Math.min(dt, 0.05)
    u.uPixelRatio.value = state.gl.getPixelRatio()
    u.uCopyMask.value = copyMask
    // pointer → a soft lift travelling across the near terrain
    const target = new THREE.Vector2(frameState.pointer.x * 7, -1.5 - frameState.pointer.y * 2.5)
    u.uPointer.value.lerp(target, 0.06)
    u.uPointerStrength.value = THREE.MathUtils.lerp(u.uPointerStrength.value, reducedMotion ? 0 : 1, 0.02)
  })

  return <points geometry={geo} material={mat} position={[0, y, 0]} frustumCulled={false} renderOrder={-1} />
}
