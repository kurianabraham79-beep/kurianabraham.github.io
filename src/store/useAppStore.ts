import { create } from 'zustand'
import type { ChapterId, StageId } from '../data/site.config'

export type Quality = 'low' | 'medium' | 'high'

type AppState = {
  /** Intro sequence finished (or skipped). */
  introDone: boolean
  /** WebGL scene compiled and rendering (or fallback in place). */
  sceneReady: boolean
  reducedMotion: boolean
  quality: Quality
  /** When true, adaptive quality never downgrades (set via ?quality=). */
  qualityLocked: boolean
  webgl: boolean
  activeChapter: ChapterId
  activeStage: StageId
  /** Increments each time "See the Pipeline" is pressed, so the pipeline can run its tour. */
  tourToken: number
  /** Slug of the open case study, or null. Mirrors location.hash. */
  route: string | null
  menuOpen: boolean
  setIntroDone: () => void
  setSceneReady: () => void
  setActiveChapter: (c: ChapterId) => void
  setActiveStage: (s: StageId) => void
  startTour: () => void
  setRoute: (slug: string | null) => void
  setMenuOpen: (v: boolean) => void
  setQuality: (q: Quality) => void
  init: (v: { reducedMotion: boolean; quality: Quality; webgl: boolean; qualityLocked: boolean }) => void
}

export const useAppStore = create<AppState>((set) => ({
  introDone: false,
  sceneReady: false,
  reducedMotion: false,
  quality: 'high',
  qualityLocked: false,
  webgl: true,
  activeChapter: 'intro',
  activeStage: 'ingest',
  tourToken: 0,
  route: null,
  menuOpen: false,
  setIntroDone: () => set({ introDone: true }),
  setSceneReady: () => set({ sceneReady: true }),
  setActiveChapter: (activeChapter) => set({ activeChapter }),
  setActiveStage: (activeStage) => set({ activeStage }),
  startTour: () => set((s) => ({ tourToken: s.tourToken + 1, activeStage: 'ingest' })),
  setRoute: (route) => set({ route }),
  setMenuOpen: (menuOpen) => set({ menuOpen }),
  setQuality: (quality) => set({ quality }),
  init: (v) => set(v),
}))

/**
 * Non-reactive values shared with the render loop (avoid React re-renders at 60fps).
 */
export const frameState = {
  pointer: { x: 0, y: 0 },
  /** 0 at top of hero, 1 once hero has scrolled out. */
  heroProgress: 0,
  heroVisible: true,
  assemble: 0,
}
