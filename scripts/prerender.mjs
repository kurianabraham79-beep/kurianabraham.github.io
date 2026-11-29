/**
 * Inlines the server-rendered app into dist/index.html.
 * Runs after `vite build` (client) and `vite build --ssr src/entry-server.tsx --outDir dist-ssr`.
 */
import { readFileSync, rmSync, writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'

const root = resolve(import.meta.dirname, '..')
const ssrEntry = resolve(root, 'dist-ssr/entry-server.js')
const { render } = await import(pathToFileURL(ssrEntry).href)

const html = render()
const indexPath = resolve(root, 'dist/index.html')
const template = readFileSync(indexPath, 'utf8')
if (!template.includes('<div id="root"></div>')) throw new Error('prerender: #root placeholder not found')
writeFileSync(indexPath, template.replace('<div id="root"></div>', `<div id="root">${html}</div>`))
rmSync(resolve(root, 'dist-ssr'), { recursive: true, force: true })
console.log(`prerender: inlined ${(html.length / 1024).toFixed(1)} KB of HTML into dist/index.html`)
