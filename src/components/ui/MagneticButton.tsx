import { useEffect, useRef, type ReactNode } from 'react'
import { gsap } from 'gsap'
import { useAppStore } from '../../store/useAppStore'

type Props = {
  children: ReactNode
  className?: string
  onClick?: () => void
  href?: string
  external?: boolean
  strength?: number
  ariaLabel?: string
}

/**
 * Button/link that leans gently towards the pointer. Only active for fine
 * pointers and when motion is allowed; otherwise a plain element.
 */
export function MagneticButton({ children, className = '', onClick, href, external, strength = 0.28, ariaLabel }: Props) {
  const ref = useRef<HTMLElement>(null)
  const reducedMotion = useAppStore((s) => s.reducedMotion)

  useEffect(() => {
    const el = ref.current
    if (!el || reducedMotion || !window.matchMedia('(pointer: fine)').matches) return
    const xTo = gsap.quickTo(el, 'x', { duration: 0.5, ease: 'power3.out' })
    const yTo = gsap.quickTo(el, 'y', { duration: 0.5, ease: 'power3.out' })
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect()
      xTo((e.clientX - (r.left + r.width / 2)) * strength)
      yTo((e.clientY - (r.top + r.height / 2)) * strength)
    }
    const leave = () => {
      xTo(0)
      yTo(0)
    }
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerleave', leave)
    return () => {
      el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerleave', leave)
    }
  }, [reducedMotion, strength])

  if (href) {
    return (
      <a
        ref={ref as React.RefObject<HTMLAnchorElement>}
        className={className}
        href={href}
        aria-label={ariaLabel}
        {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
      >
        {children}
      </a>
    )
  }
  return (
    <button
      ref={ref as React.RefObject<HTMLButtonElement>}
      className={className}
      onClick={onClick}
      aria-label={ariaLabel}
      type="button"
    >
      {children}
    </button>
  )
}
