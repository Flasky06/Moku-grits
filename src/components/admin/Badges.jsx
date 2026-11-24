export function StatusBadge({ status }) {
  const active = status === 'active'
  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${
        active ? 'bg-brand-soft text-brand' : 'bg-surface-raised text-ink-muted'
      }`}
    >
      {active ? 'Active' : 'Draft'}
    </span>
  )
}

