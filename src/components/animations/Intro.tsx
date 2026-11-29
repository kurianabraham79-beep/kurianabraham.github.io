import { useEffect, useRef, useState } from 'react'
import { gsap } from 'gsap'
import { frameState, useAppStore } from '../../store/useAppStore'
import './intro.css'

const SEEN_KEY = 'ka-intro-seen'

function readSeen() {
  try {
    return sessionStorage.getItem(SEEN_KEY) === '1'
  } catch {
    return false
  }
}
function writeSeen() {
  try {
    sessionStorage.setItem(SEEN_KEY, '1')
  } catch {
    /* storage unavailable — intro may replay, which is harmless */
  }
}

/**
 * ~2s opening: particles converge into the globe, the KA monogram flashes,
 * then UI reveals. Skippable (button, Esc, click) and skipped entirely for
 * reduced-motion users and on repeat visits within the session.
 */
export function Intro() {
  const sceneReady = useAppStore((s) => s.sceneReady)
  const reducedMotion = useAppStore((s) => s.reducedMotion)
  const setIntroDone = useAppStore((s) => s.setIntroDone)
  const introDone = useAppStore((s) => s.introDone)
  const [instant] = useState(() => readSeen())
  const [forceStart, setForceStart] = useState(false)
  const tl = useRef<gsap.core.Timeline | null>(null)
  const root = useRef<HTMLDivElement>(null)

  // Don't wait forever for WebGL to compile.
  useEffect(() => {
    const id = window.setTimeout(() => setForceStart(true), 1600)
    return () => window.clearTimeout(id)
  }, [])

  useEffect(() => {
    if (introDone) return
    if (instant || reducedMotion) {
      frameState.assemble = 1
      setIntroDone()
      return
    }
    if (!sceneReady && !forceStart) return
    if (tl.current) return

    const finish = () => {
      writeSeen()
      setIntroDone()
    }
    const t = gsap.timeline({ onComplete: () => root.current && (root.current.style.display = 'none') })
    // Globe particles converge; the KA/ monogram (nav logo) resolves, then the
    // rest of the navigation hands over. Hero copy is already on screen (CSS).
    t.to(frameState, { assemble: 1, duration: 1.75, ease: 'power2.inOut' }, 0)
      .fromTo('.nav__logo', { autoAlpha: 0, y: -8 }, { autoAlpha: 1, y: 0, duration: 0.7, ease: 'power3.out' }, 0.3)
      .fromTo('.nav__logo span', { scaleY: 0 }, { scaleY: 1, duration: 0.5, ease: 'power3.inOut' }, 0.6)
      .call(finish, [], 0.95)
      .to(root.current, { autoAlpha: 0, duration: 0.4 }, 1.35)
    tl.current = t
  }, [sceneReady, forceStart, instant, reducedMotion, introDone, setIntroDone])

  useEffect(() => {
    const skip = (e: KeyboardEvent) => {
      if (e.key === 'Escape') tl.current?.progress(1)
    }
    window.addEventListener('keydown', skip)
    return () => window.removeEventListener('keydown', skip)
  }, [])

  if (instant || reducedMotion) return null

  return (
    <div ref={root} className="intro" aria-hidden={introDone}>
      <button className="intro__skip label" onClick={() => tl.current?.progress(1)}>
        Skip intro <kbd>Esc</kbd>
      </button>
    </div>
  )
}
