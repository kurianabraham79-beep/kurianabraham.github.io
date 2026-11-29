/** Deterministic pseudo-random in [0,1). Kept separate from geo.ts so 2D
 *  artwork doesn't pull the land-mask data into the main bundle. */
export function hash(n: number): number {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453
  return s - Math.floor(s)
}
