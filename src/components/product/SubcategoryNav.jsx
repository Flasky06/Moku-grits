import { Link } from 'react-router-dom'

// Pills for the subcategories of the group being browsed ("All Mobile Accessories", "Power Banks"…).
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
