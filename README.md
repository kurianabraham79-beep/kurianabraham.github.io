# Kurian Abraham — Immersive Data Engineering Portfolio

An art-directed, single-page portfolio for **kurianabraham.site**: a real-time WebGL particle globe
centred on Bangalore, a flowing particle terrain, an interactive Ingest → Transform → Validate → Report
pipeline, case-study pages, an orbital skills map and a live Bangalore clock.

**Stack:** React 19 · Vite 8 · TypeScript 6 · Three.js r187 · @react-three/fiber 9 · custom GLSL ·
GSAP 3 + ScrollTrigger · Lenis · Motion · Zustand · Lucide · plain CSS (design tokens) · Playwright ·
ESLint · Prettier.

---

## Quick start

Requires **Node.js 20+** (developed on Node 26 LTS, npm 11).

```bash
npm install
npm run dev            # http://localhost:5173
```

| Script                   | What it does                                                                       |
| ------------------------ | ---------------------------------------------------------------------------------- |
| `npm run dev`            | Vite dev server with HMR                                                           |
| `npm run build`          | Type-check + production build to `dist/`, with the page prerendered to static HTML |
| `npm run preview`        | Serve the production build on http://localhost:4173                                |
| `npm run lint`           | ESLint (typescript-eslint + react-hooks)                                           |
| `npm run format`         | Prettier write                                                                     |
| `npm run test:e2e`       | Builds, serves and runs the Playwright suite + screenshots                         |
| `npm run build:landmask` | Regenerates `src/data/landmask.ts` from Natural Earth data                         |

First-time Playwright setup: `npx playwright install chromium`.

Append `?quality=low|medium|high` to the URL to pin graphics quality (handy for testing).

---

## Editing your content

Content was imported from the live site at kurianabraham.site (30 Nov 2026).
**Everything you'd want to change lives in [`src/data/site.config.ts`](src/data/site.config.ts).**
Rendering code never hard-codes portfolio content.

| Section         | What to edit                                                                                                                   |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| Identity / hero | `identity`, `heroFacts` (only add numeric claims that are true, e.g. years of experience)                                      |
| Pipeline        | `pipelineStages` — copy, concepts and questions for each stage                                                                 |
| Projects        | `projects[]` — overview, problem, approach, architecture, `stack`, `dataFlow`, `challenges`, `results`, `screenshots`, `links` |
| Skills          | `skillCategories[].skills[]` — **set `verified: true`** for each tool you genuinely use                                        |
| About           | `about`                                                                                                                        |
| Contact         | `contact.email / linkedin / github / resume` — `null` hides the link                                                           |
| Globe arcs      | `globeNodes` — decorative, labelled "Illustrative link" in the UI                                                              |

### How placeholders behave

- `null` → hidden everywhere.
- `placeholder('hint')` → shown as a dashed amber note **only in `npm run dev`**, hidden in production.
- Skills with `verified: false` are shown (dashed) in dev and **removed from production builds**.
- A Playwright test (`Content integrity`) fails if any placeholder or unverified skill leaks into production.

### Adding project screenshots / resume

Put files in `public/` (e.g. `public/projects/revenue-1.png`, `public/resume.pdf`) and reference them as
`/projects/revenue-1.png` / `/resume.pdf` in the config.

---

## Project structure

```
src/
  components/
    animations/   Intro (≈1.4 s, skippable, once per session)
    layout/       Nav, mobile menu, chapter rail
    three/        GlobeScene (lazy), Globe, Markers, OrbitRings, Terrain, FallbackGlobe, overlay
    ui/           MagneticButton, Editable (placeholder handling)
  sections/       Hero, Pipeline, Projects (+ CaseStudy), Skills, About, Contact
  shaders/        globe.ts, terrain.ts (GLSL)
  hooks/          smooth scroll (Lenis⇄GSAP), scroll choreography, hash routing, clock, media query
  store/          Zustand app state + non-reactive frame state for the render loop
  data/           site.config.ts (content) · landmask.ts (generated)
  styles/         tokens.css (design system) · global.css
  utils/          geo (lat/lon, Fibonacci sphere, land mask) · device capability · hash
scripts/          build-landmask.mjs
tests/            portfolio.spec.ts (behaviour) · visual.spec.ts (breakpoints + screenshots)
screenshots/      Latest captured screenshots (generated by the visual test)
```

### Technical notes

- **Globe:** up to ~33k land particles sampled on a Fibonacci sphere and filtered by a 0.5° land mask
  generated from **Natural Earth 1:50m land polygons (public domain)** via the `world-atlas` package.
  Assembly, lighting, limb fade and twinkle run in a single vertex shader; arcs and orbit packets are
  shader-driven line segments. One draw call per layer, no per-particle objects.
- **Adaptive quality:** `low / medium / high` tiers chosen from cores, memory, screen size and pointer type;
  device-pixel-ratio is capped per tier, and a frame-rate guard steps quality down on sustained < 30 fps.
- **Pausing:** the canvas stops rendering (`frameloop="never"`) when the hero is off-screen or the tab is
  hidden; the pipeline SVG animation pauses via IntersectionObserver.
- **Disposal:** every geometry, material and texture created in the 3D scene is disposed on unmount.
- **Fallback:** without WebGL, a static 2D-canvas globe (same land data, Bangalore marked) is rendered.
- **Reduced motion:** intro skipped, Lenis disabled (native scroll), idle rotation/terrain motion stopped,
  scroll-scrubbed figures jump to their final state.
- **Routing:** case studies are hash routes (`#/work/<slug>`) — deep-linkable, back-button aware, and
  work on any static host without rewrites.
- **Bundle:** three.js + R3F + the land mask live in a lazily-loaded chunk; the main bundle is ~174 KB gzip.

---

## Deployment

The output in `dist/` is fully static.

**Vercel / Netlify / Cloudflare Pages:** framework preset _Vite_, build command `npm run build`,
output directory `dist`. No server rewrites are needed (hash routing).

**Any static host / S3 + CDN:** upload the contents of `dist/`. Serve `index.html` with a short cache and
`/assets/*` with a long immutable cache (filenames are content-hashed).

Point `kurianabraham.site` at the host and update `index.html` meta tags / `public/sitemap.xml` if the
domain changes. **Nothing has been deployed** — publishing is left to you.

---

## Credits & licences

- Geographic data: Natural Earth (public domain) via `world-atlas` (ISC).
- Fonts: Manrope, Inter, IBM Plex Mono — SIL Open Font License, self-hosted via Fontsource.
- Icons: Lucide (ISC).
