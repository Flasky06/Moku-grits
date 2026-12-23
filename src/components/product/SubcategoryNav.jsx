import { Link } from 'react-router-dom'

// Phones and tablets: pills for the subcategories of the group being browsed ("All Mobile Accessories", "Power Banks"…).
// Only subcategories that have products are shown.
export default function SubcategoryNav({ group, subcategories, activeSlug, counts }) {
  const visible = subcategories.filter((c) => counts[c.id])
  if (!visible.length) return null

  const pill = (active) =>
    `shrink-0 rounded-full border px-3.5 py-1.5 text-sm font-medium whitespace-nowrap transition ${
      active ? 'border-brand bg-brand text-white' : 'border-border-strong text-ink-muted hover:border-ink-subtle hover:text-ink'
    }`

  return (
    <nav aria-label={`${group.name} subcategories`} className="scrollbar-none -mx-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0">
      <Link to={`/?category=${group.slug}`} className={pill(activeSlug === group.slug)}>
        All {group.name}
      </Link>
      {visible.map((c) => (
        <Link key={c.id} to={`/?category=${c.slug}`} className={pill(activeSlug === c.slug)}>
          {c.name} <span className="opacity-70">{counts[c.id]}</span>
        </Link>
      ))}
    </nav>
  )
}

// Computers: the same subcategories as a list at the top of the left side, with counts.
export function SubcategoryList({ group, subcategories, activeSlug, counts }) {
  const visible = subcategories.filter((c) => counts[c.id])
  if (!visible.length) return null

  const total = visible.reduce((sum, c) => sum + counts[c.id], counts[group.id] ?? 0)
  const row = (c, label, count) => {
    const active = activeSlug === c.slug
    return (
      <li key={c.id}>
        <Link
          to={`/?category=${c.slug}`}
          aria-current={active ? 'page' : undefined}
          className={`flex items-center justify-between gap-3 rounded-lg px-2 py-2 text-sm transition ${
            active ? 'bg-brand-soft font-semibold text-brand' : 'text-ink-muted hover:bg-surface-muted hover:text-ink'
          }`}
        >
          {label}
          <span className="text-xs font-normal text-ink-subtle tabular-nums">{count}</span>
        </Link>
      </li>
    )
  }

  return (
    <nav aria-label={`${group.name} subcategories`} className="mb-6 border-b border-border pb-6">
      <h2 className="mb-3 text-sm font-semibold">{group.name}</h2>
      <ul className="space-y-0.5">
        {row(group, 'All', total)}
        {visible.map((c) => row(c, c.name, counts[c.id]))}
      </ul>
    </nav>
  )
}
