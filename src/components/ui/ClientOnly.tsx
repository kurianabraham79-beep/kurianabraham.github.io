import { useEffect, useState, type ReactNode } from 'react'

/**
 * Renders children only after hydration (for browser-only UI such as the
 * intro). With `idle`, waits for the browser to be idle first so heavy work
 * (the WebGL globe) stays out of the critical loading path.
 */
export function ClientOnly({ children, idle = false }: { children: ReactNode; idle?: boolean }) {
  const [mounted, setMounted] = useState(false)
  useEffect(() => {
    if (!idle) {
      setMounted(true)
      return
    }
    const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number }
    if (w.requestIdleCallback) {
      const id = w.requestIdleCallback(() => setMounted(true), { timeout: 1200 })
      return () => window.cancelIdleCallback?.(id)
    }
    const t = window.setTimeout(() => setMounted(true), 250)
    return () => window.clearTimeout(t)
  }, [idle])
  return mounted ? children : null
}
