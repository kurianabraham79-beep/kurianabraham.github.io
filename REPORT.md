# Testing & Performance Report

_Date: 30 Nov 2026 · Machine: Windows 11 Pro · Node 26.13.1 LTS · npm 11.20.0_

Everything below was actually executed in this environment. Nothing is estimated.

## 1. Environment & setup

| Item          | Finding / action                                                                                                        |
| ------------- | ----------------------------------------------------------------------------------------------------------------------- |
| Node.js / npm | Not installed at start. Installed **Node.js 26.13.1 LTS** with `winget` (approved by you).                              |
| Git           | **Not installed.** The project is not under version control yet.                                                        |
| Workspace     | `Documents` had no web project. A new project was scaffolded in `Documents/kurian-portfolio`. Nothing else was touched. |
| Scaffold      | `create-vite@9.4` `react-ts` template (React 19.3, Vite 8.4).                                                           |

### Dependency decisions

| Package                                                                                   | Decision                                                                                                                                                                                      |
| ----------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `typescript`                                                                              | Pinned to **6.0.3**. The template ships TS 7.0, but `typescript-eslint` 8.74 only supports TS < 6.1.                                                                                          |
| ESLint                                                                                    | Replaced the template's oxlint with ESLint 10 + `typescript-eslint` + `eslint-plugin-react-hooks`, as the brief asks.                                                                         |
| `@react-three/drei`                                                                       | Installed, then **removed**. Its `<Html>` rendered an empty container with R3F 9 / React 19. It was replaced by a small DOM overlay positioned from the render loop, plus a custom FPS guard. |
| `@fontsource-variable/manrope`, `@fontsource-variable/inter`, `@fontsource/ibm-plex-mono` | Added so the fonts are self-hosted (OFL licence).                                                                                                                                             |
| `world-atlas`, `topojson-client` (dev only)                                               | Added for build-time generation of the public-domain land mask. They are not shipped.                                                                                                         |
| `globals`, `@eslint/js` (dev only)                                                        | Required by the ESLint flat config.                                                                                                                                                           |

## 2. Static checks

| Check            | Command                     | Result                   |
| ---------------- | --------------------------- | ------------------------ |
| Type-check       | `tsc -b`                    | ✅ 0 errors              |
| Lint             | `eslint . --max-warnings=0` | ✅ 0 errors, 0 warnings  |
| Formatting       | `prettier --check .`        | ✅ all files formatted   |
| Production build | `vite build`                | ✅ builds in about 0.6 s |

### Production bundle

| Chunk                                        | Raw                | Gzip       | Loaded                      |
| -------------------------------------------- | ------------------ | ---------- | --------------------------- |
| `index.js` (React, GSAP, Lenis, Motion, app) | 513 KB             | **174 KB** | initially                   |
| `index.css`                                  | 49 KB              | 12 KB      | initially                   |
| `GlobeScene.js` (three.js, R3F, shaders)     | 940 KB             | **250 KB** | lazily, after first paint   |
| `geo.js` (land mask)                         | 44 KB              | 6 KB       | lazily                      |
| `FallbackGlobe.js`                           | 1.6 KB             | 0.9 KB     | only without WebGL          |
| Fonts (Latin subsets actually used)          | about 100 KB woff2 | –          | initially, by unicode-range |

## 3. Playwright suite — **22 / 22 passed**

Run with `npx playwright test`. The suite tests the **production build** (`vite preview`) in Chromium 1255. Rendering is software WebGL via SwiftShader.

| #     | Test                                                                                        | Result |
| ----- | ------------------------------------------------------------------------------------------- | ------ |
| 1     | Hero, globe canvas and Bangalore tooltip render, with **no console errors**                 | ✅     |
| 2     | Intro is skippable and not replayed in the same session                                     | ✅     |
| 3     | **Globe drag rotates the view** (tooltip screen position changes)                           | ✅     |
| 4     | "Explore My Work" scrolls to Selected Work                                                  | ✅     |
| 5     | "See the Pipeline" scrolls to the pipeline **and starts the guided tour**                   | ✅     |
| 6     | All primary nav links and "Let's Connect" reach their chapters (`aria-current` updates)     | ✅     |
| 7     | Pipeline: clicking stages updates the panel; arrow keys work; "Next" button works           | ✅     |
| 8     | Hero "What I do" tiles open the matching pipeline stage                                     | ✅     |
| 9     | Case study opens, "Next case study" works, Esc closes, URL hash updates                     | ✅     |
| 10    | Concept project is clearly labelled "Concept · design exploration"                          | ✅     |
| 11    | Deep link `#/work/<slug>` opens a case study directly                                       | ✅     |
| 12    | **No placeholders, unverified skills or empty/null links leak into production**             | ✅     |
| 13    | Bangalore clock shows a valid `HH:MM:SS`                                                    | ✅     |
| 14    | Reduced motion: no intro; content visible immediately                                       | ✅     |
| 15    | Mobile (390 px, touch): menu opens and navigates                                            | ✅     |
| 16–22 | **No horizontal overflow** at 1920, 1440, 1280, 1024, 768, 390 and 360 px, with screenshots | ✅     |

### Bugs found by testing and fixed

- The hero headline stayed hidden. A CSS transform conflicted with GSAP's `yPercent`.
- Orbit rings faced the camera instead of tilting.
- Terrain was invisible. Reversed `smoothstep()` edges, which are undefined in GLSL, were rewritten in every shader.
- The drei `<Html>` tooltip rendered empty. It was replaced with a projected DOM overlay.
- The mobile menu links didn't scroll. `Lenis.start()` was cancelling the scroll animation.
- 7 px of horizontal overflow at 360 px, caused by an orbit label. Fixed.
- The globe overlapped the copy on portrait tablets. These now use a stacked layout.
- Chapter labels inherited paragraph sizing.
- The nav wasn't aligned with the content column at 1920 px.
- Low-contrast tertiary text.
- Headings were hidden from assistive tech during reveal animations. `visibility` was swapped for `opacity`.
- `robots.txt` was missing.

## 4. Lighthouse (measured)

Lighthouse 12 ran against `vite preview` on localhost, in headless Chromium 1255 with SwiftShader.

| Profile                            | Performance | Accessibility | Best practices | SEO     | FCP   | LCP   | TBT    | CLS |
| ---------------------------------- | ----------- | ------------- | -------------- | ------- | ----- | ----- | ------ | --- |
| Desktop preset                     | **99**      | **100**       | **100**        | **100** | 0.7 s | 0.8 s | 10 ms  | 0   |
| Mobile (simulated slow 4G, 4× CPU) | **76**      | **100**       | **100**        | **100** | 3.3 s | 4.2 s | 170 ms | 0   |

- An earlier mobile run, before the accessibility fixes, scored Performance 79. Expect ±3 run-to-run variance.
- Mobile LCP is the hero paragraph. It is revealed at the end of the intro choreography, so the intro (about 1.4 s) adds directly to LCP under throttling.
- These are lab numbers from a local machine. They are not field data from a deployed site.

## 5. Visual comparison with the reference

The rendered homepage follows the reference closely:

- KA/ monogram with amber slash, centred nav with amber underline, outlined "Let's Connect" button.
- Letter-spaced name label and two-line Manrope headline with amber "Analytics Builder".
- Outlined amber primary button, plus a round play button for the pipeline.
- Particle globe on the right: amber light from the upper left, cyan rim lower right, India and Bangalore in front.
- Orbital rings with tick marks, the "Bangalore — Base" tooltip, and a numbered 01–06 rail on the right.
- Particle terrain behind a "/ What I do" strip of four stage tiles.

Deliberate differences:

| Reference                              | Built                                                                   | Why                                                                      |
| -------------------------------------- | ----------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| "3+ years", "10+ projects", "5+ tools" | "04 pipeline stages", "03 case studies", "IST Bangalore base", "1 goal" | The brief forbids unverified claims. Real figures can go in `heroFacts`. |
| "1:24" next to See the Pipeline        | "4 stages"                                                              | There is no video; the button starts an interactive tour.                |
| Nav item "Insights"                    | "Expertise"                                                             | Matches the six chapters in the brief.                                   |
| Static tiles                           | Tiles link to the matching pipeline stage                               | Functional rather than decorative.                                       |

Screenshots are in [`screenshots/`](screenshots/):

- Hero at every breakpoint.
- Every section, plus a case study, at 1440 px and 390 px.

## 6. Remaining limitations and actions for you

1. **Contact links are empty.** Email, LinkedIn, GitHub and resume are all `null`, so production shows "Direct contact links will appear here shortly". Add them in `site.config.ts → contact`.
2. **No skills are verified.** All suggested skills are `verified: false`, so production shows the seven disciplines without tools. Set `verified: true` on the ones you use.
3. **Project details are placeholders.** These are hidden in production until you fill them: stack, challenges, results, screenshots, links and year. The first two projects are labelled "Completed project", based on the brief; please confirm. The overview, problem and approach text describes each project's intent only and makes no claims about results.
4. **The pipeline visualisation uses SVG + HTML, not WebGL.** This was chosen for crisp text, accessibility and low cost. The WebGL work is concentrated in the hero globe and terrain.
5. **Mobile LCP (4.2 s simulated).** Options, if you want a higher mobile score:
   - shorten or remove the intro on small screens;
   - reveal the hero copy before the intro finishes;
   - drop Motion in favour of GSAP-only transitions (saves about 30 KB gzip).
6. **Test coverage limits.**
   - Only Chromium was automated. Safari, Firefox and real iOS/Android devices were not tested.
   - WebGL ran on software rendering, so real-GPU frame rates were not measured.
   - No heap or memory profiling was done. Disposal of every Three.js geometry, material and texture is implemented, but leaks were not measured.
7. **Dev-mode start-up.** In `npm run dev` the globe takes a few seconds to appear because of unbundled module loading. The production build doesn't have this delay.
8. **Git is not installed,** so nothing has been committed. Install it with `winget install Git.Git` and run `git init` in the project folder.
9. **Not deployed,** as you instructed. See README → Deployment.

---

# Update 2 — Content import & visual refinement (30 Nov 2026)

## A. Content imported from kurianabraham.site

Read from the live site's homepage and its four `/work/*` pages:

| Area            | Imported                                                                                                                                                                                                                                                                                      |
| --------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Introduction    | "I build the pipelines, models and dashboards behind a business decision, and I can trace every number back to the row it came from." This is now the hero lead.                                                                                                                              |
| Skills          | The 11 "Tools and practices": Power BI, DAX, Power Query, SQL, Python, PySpark, AWS, Data modelling, KPI frameworks, Data quality, Automation. All are marked verified and grouped into 5 non-empty categories. Nothing else was added.                                                       |
| Projects        | **Product Sales & Revenue**, **Campaign Performance** and **Claims & Revenue Cycle** are shown as completed project work. **Fraud Analytics Data Platform** is shown as a concept. Original wording is kept: business question, what I built, what you can investigate, focus tags and tools. |
| Pipeline        | The site's Method copy: Ingest / Transform / Validate / Serve captions, plus the worked example of order A-1043 and its validation checks.                                                                                                                                                    |
| About           | "I start with the problem and work back to the data", plus the four-step process (Discover, Design, Build, Hand over).                                                                                                                                                                        |
| Contact         | `contact@kurianabraham.site`, "Discuss a role" / "Discuss a project" email shortcuts, the original heading and sub-copy, and "Available for remote projects".                                                                                                                                 |
| Hero highlights | 04 case studies · 03 analytics domains · Power BI · row-level traceability. These are verified facts; the generic "IST" and "1 Goal" items were removed.                                                                                                                                      |

**Not found on the site:**

- LinkedIn profile
- GitHub profile
- Resume
- Professional experience / employers
- Education
- Project screenshots (the site's dashboard previews are drawn in code; no images)

These are hidden; nothing is invented. The "links will appear shortly" message, empty skill categories and all placeholders are gone. A test now enforces this.

The dashboard figures shown on the old site's project cards (e.g. ₹2.45 Cr, ROI 342%) were **not** imported. They read as sample dashboard values, not verified achievements.

## B. Design critique → refinements

| #   | Finding                                             | Refinement                                                                                                        |
| --- | --------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| 1   | Hero copy was gated behind the intro, delaying LCP  | Copy is revealed with CSS animations from first paint; the intro now animates only the globe and the KA/ monogram |
| 2   | Highlights wrapped into ragged two-line labels      | Single-line rhythm with aligned dividers                                                                          |
| 3   | Diagonal moiré stripes in the land particles        | Tangential jitter and per-particle size variance                                                                  |
| 4   | Flat globe lighting                                 | Day/night terminator, specular sheen, night-side city lights                                                      |
| 5   | Thick, flat amber atmosphere                        | Thinner, sharper Fresnel rim that falls off on the shadow side                                                    |
| 6   | Arcs read as scratches across the globe             | Higher lift, glowing endpoint halos, two crossing arcs removed                                                    |
| 7   | Second orbit ring sliced across India               | Calmer orbital plane; ticks dimmed                                                                                |
| 8   | Terrain speckle behind the highlight text           | Shader mask under the copy column (desktop)                                                                       |
| 9   | Heavy headline weight                               | Manrope 440 with optical tracking; light grey ampersand                                                           |
| 10  | Glass "SaaS card" tiles                             | Editorial tiles: index, method caption, accent hairline, no blur                                                  |
| 11  | Identical chapter headers                           | Hairline chapter rule that draws on entry                                                                         |
| 12  | Terrain ended on a hard edge                        | Canvas fades out at the bottom                                                                                    |
| 13  | Stray rotating arc in the Pipeline section (bug)    | `transform-box: fill-box`                                                                                         |
| 14  | Pipeline nodes lacked context                       | Method captions under each node; checklist styling for the A-1043 record                                          |
| 15  | Mobile globe crowded the nav; rail numbers too loud | Re-framed mobile globe; quieter rail                                                                              |
| 16  | Skill orbit leaves were unlabeled dots              | Tool names on the orbit, highlighted for the active discipline                                                    |

**Performance work:**

- Production HTML is now **prerendered at build time** (`scripts/prerender.mjs`) and hydrated on the client, so text paints before any JavaScript runs.
- The globe mounts when the browser is idle.
- The globe's point cloud is built in time slices that yield to the browser.

## C. Results (measured)

|                                      | Before (update 1) | After                                                                                                                       |
| ------------------------------------ | ----------------- | --------------------------------------------------------------------------------------------------------------------------- |
| Playwright                           | 22/22             | **22/22** (content-integrity test extended)                                                                                 |
| Mobile LCP (simulated slow 4G)       | 4.2 s             | **2.4 – 2.9 s**                                                                                                             |
| Mobile FCP                           | 3.3 s             | **2.4 – 2.7 s**                                                                                                             |
| Mobile performance                   | 76                | **82 – 87** (one cold run: 70)                                                                                              |
| Desktop LCP                          | 0.8 s             | **0.6 s**                                                                                                                   |
| Desktop performance                  | 99                | **91 – 94** (TBT about 200 ms from hydrating a full prerendered page)                                                       |
| Accessibility / best practices / SEO | 100 / 100 / 100   | 100 / 100 / 100 mobile. Desktop accessibility was 97 because of rail number contrast; fixed afterwards but not re-measured. |

Before/after screenshots:

- `screenshots/before/` and `screenshots/after/` (19 pairs, same viewport and quality settings).
- Open `screenshots/compare.html` for a drag-slider comparison.

**Trade-off:** prerendering makes first paint much faster on mobile. It adds a hydration task on desktop, which costs a few desktop performance points in exchange.
