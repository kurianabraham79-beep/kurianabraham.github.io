import { useEffect } from 'react'
import Lenis from 'lenis'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useAppStore } from '../store/useAppStore'

gsap.registerPlugin(ScrollTrigger)

let lenis: Lenis | null = null

/** Scroll to a section id or element, using Lenis when active. */
export function scrollToTarget(target: string | HTMLElement, opts: { immediate?: boolean } = {}) {
  const el = typeof target === 'string' ? document.getElementById(target) : target
  if (!el) return
  // force: works even if Lenis is momentarily stopped (e.g. the menu is closing)
  if (lenis) lenis.scrollTo(el, { offset: 0, duration: 1.4, immediate: opts.immediate, force: true })
  else el.scrollIntoView({ behavior: opts.immediate ? 'auto' : 'smooth', block: 'start' })
}

export function stopScroll(stop: boolean) {
  if (!lenis) return
  if (stop) lenis.stop()
  else lenis.start()
}

/**
 * Lenis smooth scrolling, driven by GSAP's ticker so ScrollTrigger and Lenis
 * share one clock. Disabled entirely for reduced-motion users (native scroll).
 */
export function useSmoothScroll() {
  const reducedMotion = useAppStore((s) => s.reducedMotion)

  useEffect(() => {
    if (reducedMotion) return
    const l = new Lenis({ lerp: 0.1, wheelMultiplier: 1, smoothWheel: true, syncTouch: false })
    lenis = l
    l.on('scroll', ScrollTrigger.update)
    const tick = (time: number) => l.raf(time * 1000)
    gsap.ticker.add(tick)
    gsap.ticker.lagSmoothing(0)
    return () => {
      gsap.ticker.remove(tick)
      l.destroy()
      lenis = null
    }
  }, [reducedMotion])
}
