import { useState } from 'react'
import Button from '@/components/admin/Button'
import ConfirmDialog from '@/components/admin/ConfirmDialog'
import ListImport from '@/components/admin/ListImport'
import { TextInput } from '@/components/admin/FormControls'
import PageHeader from '@/components/admin/PageHeader'
import TableSkeleton from '@/components/admin/TableSkeleton'
import TextAction from '@/components/admin/TextAction'
import EmptyState from '@/components/ui/EmptyState'
import { useAuth } from '@/context/AuthContext'

function Row({ number, item, count, noun, canManage, onRename, onDelete, busy }) {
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
      <tr>
        <td colSpan={canManage ? 4 : 3}>
          <form onSubmit={handleSave} className="flex items-center gap-2">
            <TextInput
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => e.key === 'Escape' && setEditing(false)}
              aria-label={`${noun} name`}
              className="h-9 flex-1"
            />
            <TextAction type="submit" disabled={busy} strong>
              Save
            </TextAction>
            <TextAction onClick={() => setEditing(false)}>Cancel</TextAction>
          </form>
        </td>
      </tr>
    )
  }

  return (
    <tr className="hover:bg-surface-muted/60">
      <td className="text-center text-ink-subtle tabular-nums">{number}</td>
      <td className="font-medium wrap-break-word">{item.name}</td>
      <td className={`tabular-nums ${count ? '' : 'text-ink-subtle'}`}>{count}</td>
      {canManage && (
        <td className="px-1.5">
          <div className="flex justify-end gap-1">
            <TextAction onClick={startEditing} label={`Edit ${item.name}`}>
              Edit
            </TextAction>
            <TextAction onClick={() => onDelete(item)} label={`Delete ${item.name}`} danger>
              Delete
            </TextAction>
          </div>
        </td>
      )}
    </tr>
  )
}

// Admin page for a simple A–Z name list (brands, colours, variations): add, search, rename, delete.
// Staff can add; only admins see rename and delete.
//   counts:        { [id]: number of products using it }
//   blockInUse:    true → items used by products can't be deleted (brands)
//   deleteMessage: (item, count) → confirm text when deleting is allowed
//   importKind + createMany: adds "Import from Excel" ('brands' / 'colors')
export default function NamedListManager({
  title,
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
      <PageHeader title={title} />

      <form onSubmit={handleAdd} className="flex flex-col gap-2 rounded-xl border border-border bg-surface p-2 shadow-card sm:flex-row">
        <TextInput
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          placeholder={`New ${lower} name`}
          aria-label={`New ${lower} name`}
          className="sm:flex-1"
        />
        <Button type="submit" loading={busy && !pendingDelete} disabled={!newName.trim()}>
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
          className="mt-3 sm:max-w-xs"
        />
      )}

      <div className="mt-3">
        {loading && !items.length ? (
          <TableSkeleton columns={3} />
        ) : items.length === 0 ? (
          <EmptyState icon={icon} title={`No ${title.toLowerCase()} yet`} description={emptyHint} />
        ) : visible.length === 0 ? (
          <p className="py-10 text-center text-sm text-ink-subtle">Nothing matches “{search.trim()}”.</p>
        ) : (
          <div className="overflow-hidden rounded-xl border border-border bg-surface shadow-card">
            <table className="data-table">
              <thead>
                <tr>
                  <th className="w-10 text-center sm:w-12">#</th>
                  <th>{noun}</th>
                  <th className="w-21 sm:w-40">Products</th>
                  {isAdmin && <th className="w-28 text-right">Actions</th>}
                </tr>
              </thead>
              <tbody>
                {visible.map((item, index) => (
                  <Row
                    key={item.id}
                    number={index + 1}
                    item={item}
                    count={counts[item.id] ?? 0}
                    noun={noun}
                    canManage={isAdmin}
                    onRename={(x, name) => run(() => rename(x.id, name))}
                    onDelete={requestDelete}
                    busy={busy}
                  />
                ))}
              </tbody>
            </table>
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
