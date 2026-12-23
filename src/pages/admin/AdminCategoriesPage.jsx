import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { FolderTree } from 'lucide-react'
import Button from '@/components/admin/Button'
import ConfirmDialog from '@/components/admin/ConfirmDialog'
import ListImport from '@/components/admin/ListImport'
import { Field, Select, TextInput } from '@/components/admin/FormControls'
import Modal from '@/components/admin/Modal'
import Notice from '@/components/admin/Notice'
import PageHeader from '@/components/admin/PageHeader'
import RowActions from '@/components/admin/RowActions'
import TablePages from '@/components/admin/TablePages'
import TableSkeleton from '@/components/admin/TableSkeleton'
import EmptyState from '@/components/ui/EmptyState'
import { useAuth } from '@/context/AuthContext'
import { useAllProducts, useCategories } from '@/hooks/useCatalogue'
import { useTablePages } from '@/hooks/useTablePages'
import { createCategories, createCategory, deleteCategory, updateCategory } from '@/services/categoryService'
import { buildCategoryTree, childrenOf, topLevel } from '@/utils/categories'
import { tidyName } from '@/utils/names'

// Group picker shared by the add form and the inline editor.
function ParentSelect({ id, groups, value, onChange, excludeId, className = '' }) {
  return (
    <Select id={id} value={value} onChange={(e) => onChange(e.target.value)} className={className} aria-label="Group">
      <option value="">New group (top level)</option>
      {groups
        .filter((g) => g.id !== excludeId)
        .map((g) => (
          <option key={g.id} value={g.id}>
            In {g.name}
          </option>
        ))}
    </Select>
  )
}

// One row each, with the main category and the subcategory side by side. A main category's own
// row has a dash. Phones have room for one name column, so the main category goes underneath.
// `canManage`: admins can rename, move and delete; staff only add.
function CategoryRow({ category, parentName, count, canManage, onEdit, onDelete }) {
  return (
    <tr className="hover:bg-surface-muted/60">
      <td className="wrap-break-word">
        <span className="max-sm:hidden">{parentName ?? category.name}</span>
        <span className="sm:hidden">
          {category.name}
          {parentName && <span className="block text-xs text-ink-subtle">{parentName}</span>}
        </span>
      </td>
      <td className="hidden wrap-break-word sm:table-cell">
        {parentName ? category.name : <span className="text-ink-subtle">—</span>}
      </td>
      <td>
        <Link
          to={`/admin/products?category=${category.id}`}
          aria-label={`${count} ${count === 1 ? 'product' : 'products'} in ${category.name}`}
          className={`inline-block min-w-9 py-2 tabular-nums lg:pointer-fine:py-1 hover:text-brand hover:underline ${count ? '' : 'text-ink-subtle'}`}
        >
          {count}
        </Link>
      </td>
      {canManage && (
        <td className="px-1">
          <RowActions name={category.name} onEdit={() => onEdit(category)} onDelete={() => onDelete(category)} />
        </td>
      )}
    </tr>
  )
}

export default function AdminCategoriesPage() {
  const { isAdmin } = useAuth()
  const { categories, loading, reload } = useCategories()
  const { products } = useAllProducts()
  const [newName, setNewName] = useState('')
  const [newParent, setNewParent] = useState('')
  const [search, setSearch] = useState('')
  const [pendingDelete, setPendingDelete] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [panel, setPanel] = useState(null) // null | 'add' | 'import' | the category being edited

  const tree = buildCategoryTree(categories)
  const groups = topLevel(categories)
  const rows = tree.flatMap((group) => [{ category: group }, ...group.children.map((c) => ({ category: c, parentName: group.name }))])
  // Searching a main category's name also finds its subcategories.
  const term = search.trim().toLowerCase()
  const visible = term ? rows.filter((r) => `${r.category.name}\n${r.parentName ?? ''}`.toLowerCase().includes(term)) : rows
  const pages = useTablePages(visible)

  // Group counts include their subcategories' products.
  const counts = useMemo(() => {
    const direct = {}
    for (const p of products) if (p.category_id) direct[p.category_id] = (direct[p.category_id] ?? 0) + 1
    const total = { ...direct }
    for (const c of categories) if (c.parent_id) total[c.parent_id] = (total[c.parent_id] ?? 0) + (direct[c.id] ?? 0)
    return total
  }, [products, categories])

  // Names only need to be unique among siblings ("Accessories" can exist in two groups).
  const isDuplicate = (name, parentId, exceptId) =>
    categories.some(
      (c) => c.id !== exceptId && (c.parent_id ?? '') === (parentId ?? '') && c.name.trim().toLowerCase() === name.trim().toLowerCase(),
    )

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
  // A group that has subcategories stays a group.
  const canMove = !editing || !childrenOf(categories, editing.id).length

  // The add, edit and import pop-ups. Messages show inside the form while it's open.
  function openPanel(next) {
    setError('')
    setNotice('')
    setNewName(next.name ?? '')
    setNewParent(next.parent_id ?? '')
    setPanel(next)
  }

  function closeForm() {
    setPanel(null)
    setError('')
    setNewName('')
    setNewParent('')
  }

  async function handleSave(e) {
    e.preventDefault()
    if (!newName.trim()) return
    const name = tidyName(newName)
    if (isDuplicate(newName, newParent, editing?.id)) return setError(`“${name}” already exists there.`)
    const values = { name: newName, parent_id: newParent || null }
    if (await run(() => (editing ? updateCategory(editing.id, values) : createCategory(values)))) {
      closeForm()
      if (!editing) setSearch('')
      pages.reveal(({ category: c }) => c.name === name && (c.parent_id ?? null) === values.parent_id)
      setNotice(`“${name}” ${editing ? 'saved' : 'added'}.`)
    }
  }

  function requestDelete(category) {
    if (childrenOf(categories, category.id).length) {
      setError(`“${category.name}” still has subcategories. Delete or move them first.`)
      return
    }
    setPendingDelete(category)
  }

  async function confirmDelete() {
    if (await run(() => deleteCategory(pendingDelete.id))) setPendingDelete(null)
  }

  return (
    <>
      <PageHeader
        title="Categories"
        actions={
          <>
            {categories.length > 0 && (
              <TextInput
                type="search"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value)
                  pages.setPage(1)
                }}
                placeholder={`Search ${categories.length} categories`}
                aria-label="Search categories"
                className="min-h-11 w-full sm:w-56 lg:w-72"
              />
            )}
            <Button variant="secondary" onClick={() => openPanel('import')}>
              Import
            </Button>
            <Button onClick={() => openPanel('add')}>Add category</Button>
          </>
        }
      />

      {(panel === 'add' || editing) && (
        <Modal title={editing ? 'Edit category' : 'Add category'} onClose={closeForm} busy={busy}>
          <form onSubmit={handleSave}>
            <Field label="Name" htmlFor="new-category">
              <TextInput id="new-category" data-autofocus autoComplete="off" value={newName} onChange={(e) => setNewName(e.target.value)} />
            </Field>
            {canMove && (
              <Field label="Group" htmlFor="new-category-group" className="mt-4">
                <ParentSelect id="new-category-group" groups={groups} value={newParent} onChange={setNewParent} excludeId={editing?.id} />
              </Field>
            )}
            <Notice className="mt-3">{error}</Notice>
            <div className="mt-6 flex justify-end gap-2">
              <Button variant="secondary" onClick={closeForm} disabled={busy}>
                Cancel
              </Button>
              <Button type="submit" loading={busy} disabled={!newName.trim()}>
                {editing ? 'Save' : 'Add category'}
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {panel === 'import' && (
        <ListImport
          kind="categories"
          items={categories}
          onDone={reload}
          onClose={() => setPanel(null)}
          importRows={async (rows) => {
            const { groups: g, categories: c } = await createCategories(rows)
            const parts = [g && `${g} new ${g === 1 ? 'group' : 'groups'}`, c && `${c} ${c === 1 ? 'category' : 'categories'}`].filter(Boolean)
            return `Added ${parts.join(' and ') || 'nothing new'}.`
          }}
        />
      )}

      {!panel && <Notice className="mb-3">{error}</Notice>}
      <Notice tone="success" className="mb-3">
        {notice}
      </Notice>

      <div>
        {loading && !categories.length ? (
          <TableSkeleton columns={3} />
        ) : tree.length === 0 ? (
          <EmptyState icon={FolderTree} title="No categories yet" description="Add a group first, then subcategories inside it." />
        ) : visible.length === 0 ? (
          <p className="py-10 text-center text-sm text-ink-subtle">Nothing matches “{search.trim()}”.</p>
        ) : (
          <div className="overflow-hidden rounded-xl border border-border bg-surface shadow-card">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Category</th>
                  <th className="hidden sm:table-cell">Subcategory</th>
                  <th className="w-21 sm:w-28">Products</th>
                  {isAdmin && <th className="w-24 text-right">Actions</th>}
                </tr>
              </thead>
              <tbody>
                {pages.items.map(({ category: c, parentName }) => (
                  <CategoryRow
                    key={c.id}
                    category={c}
                    parentName={parentName}
                    count={counts[c.id] ?? 0}
                    canManage={isAdmin}
                    onEdit={openPanel}
                    onDelete={requestDelete}
                  />
                ))}
              </tbody>
            </table>
            <TablePages pages={pages} />
          </div>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="Delete category?"
        message={
          pendingDelete &&
          (counts[pendingDelete.id]
            ? `${counts[pendingDelete.id]} product(s) in “${pendingDelete.name}” will become uncategorised. The products themselves are kept.`
            : `“${pendingDelete.name}” will be deleted.`)
        }
        loading={busy}
        onConfirm={confirmDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </>
  )
}
