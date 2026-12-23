import { useState } from 'react'
import Button from '@/components/admin/Button'
import ConfirmDialog from '@/components/admin/ConfirmDialog'
import ListImport from '@/components/admin/ListImport'
import { Field, TextInput } from '@/components/admin/FormControls'
import Modal from '@/components/admin/Modal'
import Notice from '@/components/admin/Notice'
import PageHeader from '@/components/admin/PageHeader'
import TableSkeleton from '@/components/admin/TableSkeleton'
import TextAction from '@/components/admin/TextAction'
import EmptyState from '@/components/ui/EmptyState'
import { useAuth } from '@/context/AuthContext'
import { tidyName } from '@/utils/names'

function Row({ number, item, count, canManage, onEdit, onDelete }) {
  return (
    <tr className="hover:bg-surface-muted/60">
      <td className="text-center text-ink-subtle tabular-nums">{number}</td>
      <td className="font-medium wrap-break-word">{item.name}</td>
      <td className={`tabular-nums ${count ? '' : 'text-ink-subtle'}`}>{count}</td>
      {canManage && (
        <td className="px-1.5">
          <div className="flex justify-end gap-1">
            <TextAction onClick={() => onEdit(item)} label={`Edit ${item.name}`}>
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
  const [notice, setNotice] = useState('')
  const [panel, setPanel] = useState(null) // null | 'add' | 'import' | the item being edited

  const term = search.trim().toLowerCase()
  const visible = term ? items.filter((x) => x.name.toLowerCase().includes(term)) : items
  const lower = noun.toLowerCase()

  async function run(action) {
    setBusy(true)
    setError('')
    setNotice('')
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

  const editing = panel?.id ? panel : null

  // The add, edit and import pop-ups. Messages show inside the form while it's open.
  function openPanel(next) {
    setError('')
    setNotice('')
    setNewName(next.name ?? '')
    setPanel(next)
  }

  function closeForm() {
    setPanel(null)
    setError('')
    setNewName('')
  }

  async function handleSave(e) {
    e.preventDefault()
    if (!newName.trim()) return
    const name = tidyName(newName)
    if (await run(() => (editing ? rename(editing.id, newName) : create(newName)))) {
      closeForm()
      setNotice(`“${name}” ${editing ? 'saved' : 'added'}.`)
    }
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
      <PageHeader
        title={title}
        actions={
          <>
            {importKind && (
              <Button variant="secondary" onClick={() => openPanel('import')}>
                Import
              </Button>
            )}
            <Button onClick={() => openPanel('add')}>Add {lower}</Button>
          </>
        }
      />

      {(panel === 'add' || editing) && (
        <Modal title={`${editing ? 'Edit' : 'Add'} ${lower}`} onClose={closeForm} busy={busy}>
          <form onSubmit={handleSave}>
            <Field label="Name" htmlFor="new-item">
              <TextInput id="new-item" data-autofocus autoComplete="off" value={newName} onChange={(e) => setNewName(e.target.value)} />
            </Field>
            <Notice className="mt-3">{error}</Notice>
            <div className="mt-6 flex justify-end gap-2">
              <Button variant="secondary" onClick={closeForm} disabled={busy}>
                Cancel
              </Button>
              <Button type="submit" loading={busy} disabled={!newName.trim()}>
                {editing ? 'Save' : `Add ${lower}`}
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {panel === 'import' && (
        <ListImport
          kind={importKind}
          items={items}
          onDone={reload}
          onClose={() => setPanel(null)}
          importRows={async (rows) => {
            const added = await createMany(rows.map((r) => r.name))
            return `Added ${added} ${added === 1 ? lower : title.toLowerCase()}.`
          }}
        />
      )}

      {!panel && <Notice className="mb-3">{error}</Notice>}
      <Notice tone="success" className="mb-3">
        {notice}
      </Notice>

      {items.length > 10 && (
        <TextInput
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={`Search ${items.length} ${title.toLowerCase()}`}
          aria-label={`Search ${title.toLowerCase()}`}
          className="mb-3 sm:max-w-xs"
        />
      )}

      <div>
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
                    canManage={isAdmin}
                    onEdit={openPanel}
                    onDelete={requestDelete}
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
