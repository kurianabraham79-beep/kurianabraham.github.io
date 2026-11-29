import { StrictMode } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import '@fontsource-variable/manrope'
import '@fontsource-variable/inter'
import '@fontsource/ibm-plex-mono/400.css'
import '@fontsource/ibm-plex-mono/500.css'
import './styles/global.css'
import App from './App.tsx'
import { useAppStore } from './store/useAppStore'
import { detectQuality, detectWebGL, prefersReducedMotion } from './utils/device'

// Resolve device capabilities once, before the first render.
// `?quality=low|medium|high` pins graphics quality (useful for testing/screenshots).
const forced = new URLSearchParams(location.search).get('quality')
const pinned = forced === 'low' || forced === 'medium' || forced === 'high' ? forced : null
useAppStore.getState().init({
  reducedMotion: prefersReducedMotion(),
  quality: pinned ?? detectQuality(),
  webgl: detectWebGL(),
  qualityLocked: pinned !== null,
})
window.matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', (e) => {
  useAppStore.setState({ reducedMotion: e.matches })
})

if ('scrollRestoration' in history) history.scrollRestoration = 'manual'

const container = document.getElementById('root')!
const app = (
  <StrictMode>
    <App />
  </StrictMode>
)
// Production HTML is prerendered (scripts/prerender.mjs) → hydrate it.
// The dev server serves an empty #root → render from scratch.
if (container.firstElementChild) hydrateRoot(container, app)
else createRoot(container).render(app)
