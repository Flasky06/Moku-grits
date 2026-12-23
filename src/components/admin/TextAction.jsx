import { Link } from 'react-router-dom'

// Small word button for table rows (Edit, Copy, Delete). Give `label` the full meaning, e.g. "Delete Oraimo".
export default function TextAction({ to, label, danger = false, strong = false, className = '', children, ...props }) {
  const classes = `rounded-md px-1.5 py-2.5 text-xs font-semibold whitespace-nowrap transition disabled:opacity-40 xl:py-2 ${
    strong ? 'text-brand' : 'text-ink-muted'
  } ${danger ? 'hover:text-danger' : 'hover:text-brand'} ${className}`
  if (to) {
    return (
      <Link to={to} aria-label={label} className={classes}>
        {children}
      </Link>
    )
  }
  return (
    <button type="button" aria-label={label} className={classes} {...props}>
      {children}
    </button>
  )
}
