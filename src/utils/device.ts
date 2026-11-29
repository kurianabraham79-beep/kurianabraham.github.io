import type { Quality } from '../store/useAppStore'

export function detectWebGL(): boolean {
  try {
    const c = document.createElement('canvas')
    const gl = (c.getContext('webgl2') || c.getContext('webgl')) as WebGLRenderingContext | null
    const ok = !!gl
    gl?.getExtension('WEBGL_lose_context')?.loseContext()
    return ok
  } catch {
    return false
  }
}

export function detectQuality(): Quality {
  const nav = navigator as Navigator & { deviceMemory?: number }
  const cores = nav.hardwareConcurrency ?? 4
  const mem = nav.deviceMemory ?? 8
  const small = Math.min(window.innerWidth, window.innerHeight) < 600
  const coarse = window.matchMedia('(pointer: coarse)').matches
  if (cores <= 2 || mem <= 2) return 'low'
  if (small || coarse || cores <= 4 || mem <= 4) return 'medium'
  return 'high'
}

export function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

export const qualitySettings = {
  low: { landSamples: 26000, oceanSamples: 2500, terrain: [90, 34] as const, dpr: [1, 1.25] as [number, number] },
  medium: { landSamples: 52000, oceanSamples: 4500, terrain: [140, 50] as const, dpr: [1, 1.5] as [number, number] },
  high: { landSamples: 110000, oceanSamples: 9000, terrain: [210, 72] as const, dpr: [1, 1.75] as [number, number] },
}
