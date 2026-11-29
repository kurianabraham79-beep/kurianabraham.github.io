import { chapters } from '../../data/site.config'
import { useAppStore } from '../../store/useAppStore'
import { goTo } from './Nav'

/** Right-hand chapter index (01–06) plus the thin left progress rail. */
export function ChapterRail() {
  const active = useAppStore((s) => s.activeChapter)
  const introDone = useAppStore((s) => s.introDone)
  const activeIndex = chapters.findIndex((c) => c.id === active)

  return (
    <>
      <nav className={`rail${introDone ? ' is-ready' : ''}`} aria-label="Chapters">
        <ol>
          {chapters.map((c) => (
            <li key={c.id}>
              <button
                className={`rail__item${c.id === active ? ' is-active' : ''}`}
                onClick={() => goTo(c.id)}
                aria-label={`${c.index} — ${c.label}`}
                aria-current={c.id === active ? 'step' : undefined}
              >
                <span className="rail__label">{c.label}</span>
                <span className="rail__index">{c.index}</span>
              </button>
            </li>
          ))}
        </ol>
      </nav>
      <div className={`siderail${introDone ? ' is-ready' : ''}`} aria-hidden="true">
        <span className="siderail__dot" style={{ top: `${(activeIndex / (chapters.length - 1)) * 100}%` }} />
      </div>
    </>
  )
}
