/**
 * DOM tooltip elements that sit above the WebGL canvas. The render loop
 * positions them imperatively (projected marker positions), so tooltips cost
 * no React renders while the globe spins.
 */
export const overlay: {
  base: HTMLDivElement | null
  node: HTMLDivElement | null
  nodeName: HTMLElement | null
} = { base: null, node: null, nodeName: null }
