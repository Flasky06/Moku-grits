// Summary tile. `highlight` renders the dark featured style; `accent` (from utils/accents) colours the icon;
// `onClick` makes it a filter.
export default function StatCard({ icon: Icon, label, value, highlight = false, accent, active = false, onClick }) {
  const Tag = onClick ? 'button' : 'div'

  return (
    <Tag
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      aria-pressed={onClick ? active : undefined}
      className={`relative overflow-hidden rounded-2xl border p-4 text-left transition sm:p-5 ${
        highlight
          ? 'border-brand bg-brand text-white'
          : `bg-surface shadow-card ${active ? 'border-brand ring-1 ring-brand' : 'border-border'} ${onClick ? 'hover:border-border-strong' : ''}`
      }`}
    >
      {highlight && <span className="pointer-events-none absolute -top-10 -right-10 size-32 rounded-full bg-white/5" />}
      <span
        className={`flex size-10 items-center justify-center rounded-xl ${highlight ? 'bg-white/10 text-highlight' : accent ? `${accent.soft} ${accent.text}` : 'bg-surface-raised text-brand'}`}
      >
        <Icon className="size-5" aria-hidden="true" />
      </span>
      <span className={`mt-4 block text-[11px] font-semibold tracking-wider uppercase ${highlight ? 'text-white/75' : 'text-ink-subtle'}`}>
        {label}
      </span>
      <span className="mt-0.5 block text-2xl font-bold tabular-nums">{value}</span>
    </Tag>
  )
}
