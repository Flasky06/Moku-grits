// Slim summary tile on the Dashboard. `highlight` gives it the brand colour.
export default function StatCard({ label, value, highlight = false }) {
  return (
    <div className={`rounded-xl border px-4 py-3 ${highlight ? 'border-brand bg-brand text-white' : 'border-border bg-surface shadow-card'}`}>
      <span className="block text-xl leading-tight font-bold tabular-nums">{value}</span>
      <span className={`block truncate text-xs font-medium ${highlight ? 'text-white/90' : 'text-ink-subtle'}`}>{label}</span>
    </div>
  )
}
