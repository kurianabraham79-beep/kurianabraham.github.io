import { isPlaceholder, type Editable as EditableValue } from '../../data/site.config'

/** True when a value should render on the current build. */
export function hasContent(v: EditableValue | null | undefined): v is EditableValue {
  if (v == null) return false
  if (isPlaceholder(v)) return import.meta.env.DEV
  return v.trim().length > 0
}

/** Renders config text; placeholders are visible (dashed) only in development. */
export function EditableText({
  value,
  as: Tag = 'p',
  className,
}: {
  value: EditableValue | null
  as?: 'p' | 'span'
  className?: string
}) {
  if (value == null) return null
  if (isPlaceholder(value)) {
    if (!import.meta.env.DEV) return null
    return <Tag className={`dev-placeholder ${className ?? ''}`}>Placeholder — {value.hint}</Tag>
  }
  return <Tag className={className}>{value}</Tag>
}
