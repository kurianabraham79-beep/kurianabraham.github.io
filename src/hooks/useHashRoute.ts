import { useEffect } from 'react'
import { projects } from '../data/site.config'
import { useAppStore } from '../store/useAppStore'

const PREFIX = '#/work/'

export function parseHash(hash: string): string | null {
  if (!hash.startsWith(PREFIX)) return null
  const slug = decodeURIComponent(hash.slice(PREFIX.length))
  return projects.some((p) => p.slug === slug) ? slug : null
}

export function openProject(slug: string) {
  // moving between case studies replaces the entry so "back" returns to the site
  const already = useAppStore.getState().route !== null
  history[already ? 'replaceState' : 'pushState']({ fromSite: true }, '', PREFIX + slug)
  useAppStore.getState().setRoute(slug)
}

export function closeProject() {
  if (window.history.state?.fromSite) window.history.back()
  else {
    history.replaceState(null, '', window.location.pathname + window.location.search + '#work')
    useAppStore.getState().setRoute(null)
  }
}

/** Keeps the store's route in sync with `#/work/<slug>` hash routes. */
export function useHashRoute() {
  const setRoute = useAppStore((s) => s.setRoute)
  useEffect(() => {
    const sync = () => setRoute(parseHash(window.location.hash))
    sync()
    window.addEventListener('hashchange', sync)
    window.addEventListener('popstate', sync)
    return () => {
      window.removeEventListener('hashchange', sync)
      window.removeEventListener('popstate', sync)
    }
  }, [setRoute])
}
