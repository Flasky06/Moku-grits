import { useState } from 'react'
import { Check, Pencil, Plus, Trash2, X } from 'lucide-react'
import Button from '@/components/admin/Button'
import ConfirmDialog from '@/components/admin/ConfirmDialog'
import ListImport from '@/components/admin/ListImport'
import { TextInput } from '@/components/admin/FormControls'
import PageHeader from '@/components/admin/PageHeader'
import Spinner from '@/components/admin/Spinner'
import EmptyState from '@/components/ui/EmptyState'
import { useAuth } from '@/context/AuthContext'

const iconButton = 'flex size-9 shrink-0 items-center justify-center rounded-lg text-ink-muted hover:bg-surface-raised hover:text-ink'

function Row({ item, count, noun, canManage, onRename, onDelete, busy }) {
  const [editing, setEditing] = useState(false)
  const [name, setName] = useState(item.name)

  // The saved name can differ from what was typed (see utils/names).
  function startEditing() {
    setName(item.name)
    setEditing(true)
  }

  async function handleSave(e) {
    e.preventDefault()
    if (!name.trim()) return
    if (await onRename(item, name)) setEditing(false)
  }

  if (editing) {
    return (
      <form onSubmit={handleSave} className="flex items-center gap-2 px-4 py-2.5 sm:px-5">
        <TextInput
          autoFocus
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => e.key === 'Escape' && setEditing(false)}
          aria-label={`${noun} name`}
          className="h-9 flex-1"
        />
        <button type="submit" disabled={busy} className={`${iconButton} text-brand`} aria-label="Save">
          <Check className="size-4" />
        </button>
        <button type="button" onClick={() => setEditing(false)} className={iconButton} aria-label="Cancel">
          <X className="size-4" />
        </button>
      </form>
    )
  }

  return (
    <div className="flex items-center gap-3 px-4 py-2.5 sm:px-5">
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium">{item.name}</p>
        <p className="text-xs text-ink-subtle">
          {count} {count === 1 ? 'product' : 'products'}
        </p>
      </div>
      {canManage && (
        <>
          <button type="button" onClick={startEditing} className={iconButton} aria-label={`Rename ${item.name}`}>
            <Pencil className="size-4" />
          </button>
          <button type="button" onClick={() => onDelete(item)} className={`${iconButton} hover:text-danger`} aria-label={`Delete ${item.name}`}>
            <Trash2 className="size-4" />
          </button>
        </>
      )}
    </div>
  )
}

// Admin page for a simple A–Z name list (brands, colours): add, search, rename, delete.
// Staff can add; only admins see rename and delete.
//   counts:        { [id]: number of products using it }
//   blockInUse:    true → items used by products can't be deleted (brands)
//   deleteMessage: (item, count) → confirm text when deleting is allowed
//   importKind + createMany: adds "Import from Excel" ('brands' / 'colors')
export default function NamedListManager({
  title,
  description,
  noun,
  icon,
  emptyHint,
  items,
  loading,
  reload,
  counts,
  blockInUse = false,
  deleteMessage,
  create,
  rename,
  remove,
  importKind,
  createMany,
}) {
  const { isAdmin } = useAuth()
  const [newName, setNewName] = useState('')
  const [search, setSearch] = useState('')
  const [pendingDelete, setPendingDelete] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const term = search.trim().toLowerCase()
  const visible = term ? items.filter((x) => x.name.toLowerCase().includes(term)) : items
  const lower = noun.toLowerCase()

  async function run(action) {
    setBusy(true)
    setError('')
    try {
      await action()
      reload()
      return true
    } catch (err) {
      setError(err.message)
      return false
    } finally {
      setBusy(false)
    }
  }

  async function handleAdd(e) {
    e.preventDefault()
    if (!newName.trim()) return
    if (await run(() => create(newName))) setNewName('')
  }

  function requestDelete(item) {
    if (blockInUse && counts[item.id]) {
      setError(`“${item.name}” is used by ${counts[item.id]} product(s). Move them to another ${lower} first.`)
      return
    }
    setPendingDelete(item)
  }

  async function confirmDelete() {
    if (await run(() => remove(pendingDelete.id))) setPendingDelete(null)
  }

  return (
    <>
      <PageHeader title={title} description={description} />

      <form onSubmit={handleAdd} className="flex flex-col gap-2 rounded-2xl border border-border bg-surface p-2 shadow-card sm:flex-row">
        <TextInput
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          placeholder={`New ${lower} name`}
          aria-label={`New ${lower} name`}
          className="sm:flex-1"
        />
        <Button type="submit" icon={Plus} loading={busy && !pendingDelete} disabled={!newName.trim()}>
          Add
        </Button>
      </form>

      {importKind && (
        <ListImport
          kind={importKind}
          items={items}
          onDone={reload}
          importRows={async (rows) => {
            const added = await createMany(rows.map((r) => r.name))
            return `Added ${added} ${added === 1 ? lower : title.toLowerCase()}.`
          }}
        />
      )}

      {error && (
        <p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-danger">
          {error}
        </p>
      )}

      {items.length > 10 && (
        <TextInput
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={`Search ${items.length} ${title.toLowerCase()}`}
          aria-label={`Search ${title.toLowerCase()}`}
          className="mt-4 sm:max-w-xs"
        />
      )}

      <div className="mt-4">
        {loading && !items.length ? (
          <div className="flex justify-center py-20">
            <Spinner />
          </div>
        ) : items.length === 0 ? (
          <EmptyState icon={icon} title={`No ${title.toLowerCase()} yet`} description={emptyHint} />
        ) : visible.length === 0 ? (
          <p className="py-10 text-center text-sm text-ink-subtle">Nothing matches “{search.trim()}”.</p>
        ) : (
          <div className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-surface shadow-card">
            {visible.map((item) => (
              <Row
                key={item.id}
                item={item}
                count={counts[item.id] ?? 0}
                noun={noun}
                canManage={isAdmin}
                onRename={(x, name) => run(() => rename(x.id, name))}
                onDelete={requestDelete}
                busy={busy}
              />
            ))}
          </div>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title={`Delete ${lower}?`}
        message={pendingDelete && deleteMessage(pendingDelete, counts[pendingDelete.id] ?? 0)}
        loading={busy}
        onConfirm={confirmDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </>
  )
}
