import { useEffect } from 'react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { chapters, type ChapterId } from '../data/site.config'
import { frameState, useAppStore } from '../store/useAppStore'

/**
 * Global scroll choreography:
 *  • tracks the active chapter for nav + rail
 *  • reveals chapter headings and [data-reveal] elements as they enter
 *  • tracks the pointer for the 3D camera
 */
export function useScrollChoreography() {
  const reducedMotion = useAppStore((s) => s.reducedMotion)
  const setActiveChapter = useAppStore((s) => s.setActiveChapter)

  useEffect(() => {
    const ctx = gsap.context(() => {
      chapters.forEach((c) => {
        const el = document.getElementById(c.id)
        if (!el) return
        ScrollTrigger.create({
          trigger: el,
          start: 'top 55%',
          end: 'bottom 55%',
          onToggle: (self) => self.isActive && setActiveChapter(c.id as ChapterId),
        })
      })

      // chapter rules draw in as each chapter enters
      gsap.utils.toArray<HTMLElement>('.chapter-head').forEach((head) => {
        if (reducedMotion) head.classList.add('is-in')
        else ScrollTrigger.create({ trigger: head, start: 'top 85%', once: true, onEnter: () => head.classList.add('is-in') })
      })

      if (reducedMotion) return

      gsap.utils.toArray<HTMLElement>('.chapter-head').forEach((head) => {
        // opacity (not autoAlpha) so headings stay in the accessibility tree
        gsap.from(head.children, {
          y: 40,
          opacity: 0,
          duration: 1.1,
          stagger: 0.08,
          ease: 'power3.out',
          scrollTrigger: { trigger: head, start: 'top 82%', once: true },
        })
      })

      ScrollTrigger.batch('[data-reveal]', {
        start: 'top 88%',
        once: true,
        onEnter: (els) =>
          gsap.fromTo(
            els,
            { y: 32, autoAlpha: 0 },
            { y: 0, autoAlpha: 1, duration: 1, stagger: 0.08, ease: 'power3.out', overwrite: true },
          ),
      })

      // restrained parallax on large section titles
      gsap.utils.toArray<HTMLElement>('.chapter-head h2, .contact__title').forEach((h) => {
        gsap.fromTo(
          h,
          { yPercent: 6 },
          { yPercent: -6, ease: 'none', scrollTrigger: { trigger: h, start: 'top bottom', end: 'bottom top', scrub: true } },
        )
      })
    })

    // fonts/images can shift layout after first measure
    const refresh = () => ScrollTrigger.refresh()
    document.fonts?.ready.then(refresh)
    window.addEventListener('load', refresh)

    return () => {
      ctx.revert()
      window.removeEventListener('load', refresh)
    }
  }, [reducedMotion, setActiveChapter])

  useEffect(() => {
    const move = (e: PointerEvent) => {
      frameState.pointer.x = (e.clientX / window.innerWidth) * 2 - 1
      frameState.pointer.y = -((e.clientY / window.innerHeight) * 2 - 1)
    }
    window.addEventListener('pointermove', move, { passive: true })
    return () => window.removeEventListener('pointermove', move)
  }, [])
}
