/**
 * Build-time prerender entry. `scripts/prerender.mjs` renders the app to static
 * HTML and inlines it into dist/index.html, so the hero (and all copy) paints
 * before any JavaScript runs. The client then hydrates it (see main.tsx).
 */
import { StrictMode } from 'react'
import { renderToString } from 'react-dom/server'
import App from './App'

export function render(): string {
  return renderToString(
    <StrictMode>
      <App />
    </StrictMode>,
  )
}
