import { Eye, Pencil, Trash2 } from 'lucide-react'
import { Link } from 'react-router-dom'

const base =
  'flex size-10 shrink-0 items-center justify-center rounded-lg text-ink-muted transition hover:bg-surface-raised disabled:opacity-40 lg:pointer-fine:size-8'

// View, Edit and Delete icons at the end of an Admin table row. `name` is what they act on.
// `viewTo` opens the shop page in a new tab; leave it out when customers can't see the item.
// Give `editTo` for a page or `onEdit` for a pop-up. Leave out `onDelete` for people who can't delete.
export default function RowActions({ name, viewTo, editTo, editState, onEdit, onDelete, busy = false }) {
  const edit = { className: `${base} hover:text-brand`, 'aria-label': `Edit ${name}`, title: 'Edit' }
  const pencil = <Pencil className="size-4" aria-hidden="true" />
  return (
    <div className="flex items-center justify-end">
      {viewTo && (
        <a href={viewTo} target="_blank" rel="noreferrer" className={`${base} hover:text-brand`} aria-label={`View ${name} in the shop`} title="View in shop">
          <Eye className="size-4" aria-hidden="true" />
        </a>
      )}
      {editTo ? (
        <Link to={editTo} state={editState} {...edit}>
          {pencil}
        </Link>
      ) : (
        <button type="button" onClick={onEdit} {...edit}>
          {pencil}
        </button>
      )}
      {onDelete && (
        <button type="button" onClick={onDelete} disabled={busy} className={`${base} hover:text-danger`} aria-label={`Delete ${name}`} title="Delete">
          <Trash2 className="size-4" aria-hidden="true" />
        </button>
      )}
    </div>
  )
}
