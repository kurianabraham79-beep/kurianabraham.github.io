import type { ProjectStatus } from '../../data/site.config'

export function StatusTag({ status }: { status: ProjectStatus }) {
  return (
    <span className={`status-tag status-tag--${status}`}>
      <i aria-hidden="true" />
      {status === 'concept' ? 'Concept · design exploration' : 'Completed project'}
    </span>
  )
}
