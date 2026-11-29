import { useEffect, useRef } from 'react'
import { AnimatePresence } from 'motion/react'
import * as m from 'motion/react-m'
import { ArrowUpRight } from 'lucide-react'
import { gsap } from 'gsap'
import { chapters, identity, type ChapterId } from '../../data/site.config'
import { closeProject } from '../../hooks/useHashRoute'
import { scrollToTarget, stopScroll } from '../../hooks/useSmoothScroll'
import { useAppStore } from '../../store/useAppStore'
import { MagneticButton } from '../ui/MagneticButton'
import './layout.css'

const NAV_ITEMS = chapters.filter((c) => c.id !== 'contact')

export function goTo(id: ChapterId) {
  const s = useAppStore.getState()
  // Restart Lenis *before* scrolling: Lenis.start() resets any running scroll animation.
  if (s.menuOpen) stopScroll(false)
  s.setMenuOpen(false)
  if (s.route) {
    closeProject()
    window.setTimeout(() => scrollToTarget(id), 450)
  } else scrollToTarget(id)
}

export function Nav() {
  const active = useAppStore((s) => s.activeChapter)
  const introDone = useAppStore((s) => s.introDone)
  const menuOpen = useAppStore((s) => s.menuOpen)
  const setMenuOpen = useAppStore((s) => s.setMenuOpen)
  const reducedMotion = useAppStore((s) => s.reducedMotion)
  const ref = useRef<HTMLElement>(null)

  useEffect(() => {
    if (!introDone || !ref.current) return
    if (reducedMotion) {
      gsap.set(ref.current.querySelectorAll('[data-nav-reveal]'), { autoAlpha: 1, y: 0 })
      return
    }
    gsap.fromTo(
      ref.current.querySelectorAll('[data-nav-reveal]'),
      { autoAlpha: 0, y: -14 },
      { autoAlpha: 1, y: 0, duration: 0.8, stagger: 0.06, ease: 'power3.out' },
    )
  }, [introDone, reducedMotion])

  useEffect(() => {
    stopScroll(menuOpen)
    if (!menuOpen) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setMenuOpen(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [menuOpen, setMenuOpen])

  return (
    <>
      <header ref={ref} className="nav" data-intro={introDone ? 'done' : 'pending'}>
        <a
          href="#intro"
          className="nav__logo"
          aria-label={`${identity.name} — home`}
          onClick={(e) => {
            e.preventDefault()
            goTo('intro')
          }}
        >
          {identity.monogram}
          <span>/</span>
        </a>

        <nav className="nav__links" aria-label="Primary">
          {NAV_ITEMS.map((c) => (
            <a
              key={c.id}
              href={`#${c.id}`}
              data-nav-reveal
              className={`nav__link${active === c.id ? ' is-active' : ''}`}
              aria-current={active === c.id ? 'true' : undefined}
              onClick={(e) => {
                e.preventDefault()
                goTo(c.id)
              }}
            >
              {c.nav}
            </a>
          ))}
        </nav>

        <div className="nav__cta" data-nav-reveal>
          <MagneticButton className="btn btn--ghost btn--sm" onClick={() => goTo('contact')}>
            Let’s Connect <ArrowUpRight size={15} strokeWidth={1.5} />
          </MagneticButton>
        </div>

        <button
          className={`nav__burger${menuOpen ? ' is-open' : ''}`}
          data-nav-reveal
          aria-expanded={menuOpen}
          aria-controls="mobile-menu"
          aria-label={menuOpen ? 'Close menu' : 'Open menu'}
          onClick={() => setMenuOpen(!menuOpen)}
        >
          <span />
          <span />
        </button>
      </header>

      <AnimatePresence>
        {menuOpen && (
          <m.div
            id="mobile-menu"
            className="menu"
            initial={{ clipPath: 'inset(0 0 100% 0)' }}
            animate={{ clipPath: 'inset(0 0 0% 0)' }}
            exit={{ clipPath: 'inset(0 0 100% 0)' }}
            transition={{ duration: 0.55, ease: [0.65, 0, 0.35, 1] }}
          >
            <ol className="menu__list">
              {chapters.map((c, i) => (
                <m.li
                  key={c.id}
                  initial={{ opacity: 0, y: 24 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.15 + i * 0.05, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                >
                  <a
                    href={`#${c.id}`}
                    className={active === c.id ? 'is-active' : ''}
                    onClick={(e) => {
                      e.preventDefault()
                      goTo(c.id)
                    }}
                  >
                    <span className="mono">{c.index}</span>
                    {c.label}
                  </a>
                </m.li>
              ))}
            </ol>
            <p className="menu__foot label">
              {identity.location} · {identity.domain}
            </p>
          </m.div>
        )}
      </AnimatePresence>
    </>
  )
}
