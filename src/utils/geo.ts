import { LANDMASK_B64, LANDMASK_HEIGHT, LANDMASK_WIDTH } from '../data/landmask'

let mask: Uint8Array | null = null

function getMask(): Uint8Array {
  if (mask) return mask
  const bin = atob(LANDMASK_B64)
  const out = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i)
  mask = out
  return out
}

export function isLand(lat: number, lon: number): boolean {
  const m = getMask()
  let col = Math.floor(((lon + 180) / 360) * LANDMASK_WIDTH)
  let row = Math.floor(((90 - lat) / 180) * LANDMASK_HEIGHT)
  col = ((col % LANDMASK_WIDTH) + LANDMASK_WIDTH) % LANDMASK_WIDTH
  row = Math.min(LANDMASK_HEIGHT - 1, Math.max(0, row))
  const i = row * LANDMASK_WIDTH + col
  return (m[i >> 3] & (1 << (i & 7))) !== 0
}

/** Lat/lon (degrees) → point on sphere. lon 0 sits on +X, north on +Y. */
export function latLonToVec(lat: number, lon: number, r = 1): [number, number, number] {
  const phi = ((90 - lat) * Math.PI) / 180
  const theta = ((lon + 180) * Math.PI) / 180
  return [-r * Math.sin(phi) * Math.cos(theta), r * Math.cos(phi), r * Math.sin(phi) * Math.sin(theta)]
}

/** Y rotation that brings a longitude to face +Z (towards the camera). */
export function rotationToFaceLon(lon: number): number {
  return -Math.PI / 2 - (lon * Math.PI) / 180
}

/** Evenly distributed points on a unit sphere. */
export function* fibonacciSphere(n: number) {
  const golden = Math.PI * (3 - Math.sqrt(5))
  for (let i = 0; i < n; i++) {
    const y = 1 - (i / (n - 1)) * 2
    const r = Math.sqrt(1 - y * y)
    const t = golden * i
    const x = Math.cos(t) * r
    const z = Math.sin(t) * r
    const lat = (Math.asin(y) * 180) / Math.PI
    // invert latLonToVec for lon
    const lon = (((Math.atan2(z, -x) * 180) / Math.PI + 360) % 360) - 180
    yield { x, y, z, lat, lon }
  }
}

export { hash } from './hash'
