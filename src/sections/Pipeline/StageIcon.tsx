import { Code2, Layers, ShieldCheck, BarChart3 } from 'lucide-react'
import type { StageId } from '../../data/site.config'

const icons = { ingest: Layers, transform: Code2, validate: ShieldCheck, report: BarChart3 }

export function StageIcon({ id, size = 26 }: { id: StageId; size?: number }) {
  const Icon = icons[id]
  return <Icon size={size} strokeWidth={1.25} aria-hidden="true" />
}
