import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { FolderTree } from 'lucide-react'
import Button from '@/components/admin/Button'
import ConfirmDialog from '@/components/admin/ConfirmDialog'
import ListImport from '@/components/admin/ListImport'
import { Select, TextInput } from '@/components/admin/FormControls'
import PageHeader from '@/components/admin/PageHeader'
import TableSkeleton from '@/components/admin/TableSkeleton'
import TextAction from '@/components/admin/TextAction'
import EmptyState from '@/components/ui/EmptyState'
import { useAuth } from '@/context/AuthContext'
import { useAllProducts, useCategories } from '@/hooks/useCatalogue'
import { createCategories, createCategory, deleteCategory, updateCategory } from '@/services/categoryService'
import { buildCategoryTree, childrenOf, topLevel } from '@/utils/categories'

// Group picker shared by the add form and the inline editor.
function ParentSelect({ groups, value, onChange, excludeId, className = '' }) {
  return (
    <Select value={value} onChange={(e) => onChange(e.target.value)} className={className} aria-label="Group">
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

// `canManage`: admins can rename, move and delete; staff only add.
function CategoryRow({ category, count, depth, groups, canMove, canManage, onSave, onDelete, busy }) {
  const [editing, setEditing] = useState(false)
  const [name, setName] = useState(category.name)
  const [parentId, setParentId] = useState(category.parent_id ?? '')

  // The saved name can differ from what was typed (see utils/names).
  function startEditing() {
    setName(category.name)
    setEditing(true)
  }

  async function handleSave(e) {
    e.preventDefault()
    if (!name.trim()) return
    if (await onSave(category, { name, parent_id: parentId || null })) setEditing(false)
  }

  if (editing) {
    return (
      <tr>
        <td colSpan={canManage ? 3 : 2} className={depth ? 'sm:pl-9' : ''}>
          <form onSubmit={handleSave} className="flex flex-wrap items-center gap-2">
            <TextInput
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => e.key === 'Escape' && setEditing(false)}
              aria-label="Category name"
              className="h-9 min-w-40 flex-1"
            />
            {canMove && (
              <div className="w-full sm:w-56">
                <ParentSelect groups={groups} value={parentId} onChange={setParentId} excludeId={category.id} className="h-9" />
              </div>
            )}
            <TextAction type="submit" disabled={busy} strong>
              Save
            </TextAction>
            <TextAction onClick={() => setEditing(false)}>Cancel</TextAction>
          </form>
        </td>
      </tr>
    )
  }

  // Groups are bold on a shaded row; subcategories are set in underneath.
  return (
    <tr className={depth ? 'hover:bg-surface-muted/60' : 'bg-surface-muted/70'}>
      <td className={`wrap-break-word ${depth ? 'pl-7 sm:pl-9' : 'font-semibold'}`}>{category.name}</td>
      <td>
        <Link
          to={`/admin/products?category=${category.id}`}
          aria-label={`${count} ${count === 1 ? 'product' : 'products'} in ${category.name}`}
          className={`inline-block min-w-9 py-2 tabular-nums hover:text-brand hover:underline ${count ? '' : 'text-ink-subtle'}`}
        >
          {count}
        </Link>
      </td>
      {canManage && (
        <td className="px-1.5">
          <div className="flex justify-end gap-1">
            <TextAction onClick={startEditing} label={`Edit ${category.name}`}>
              Edit
            </TextAction>
            <TextAction onClick={() => onDelete(category)} label={`Delete ${category.name}`} danger>
              Delete
            </TextAction>
          </div>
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
  const [pendingDelete, setPendingDelete] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const tree = buildCategoryTree(categories)
  const groups = topLevel(categories)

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
    if (isDuplicate(newName, newParent)) return setError(`“${newName.trim()}” already exists there.`)
    if (await run(() => createCategory({ name: newName, parent_id: newParent || null }))) setNewName('')
  }

  function handleSave(category, values) {
    if (isDuplicate(values.name, values.parent_id ?? '', category.id)) {
      setError(`“${values.name.trim()}” already exists there.`)
      return false
    }
    return run(() => updateCategory(category.id, values))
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
      <PageHeader title="Categories" />

      <form onSubmit={handleAdd} className="flex flex-col gap-2 rounded-xl border border-border bg-surface p-2 shadow-card sm:flex-row">
        <TextInput
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          placeholder="New category name"
          aria-label="New category name"
          className="sm:flex-1"
        />
        <div className="sm:w-64">
          <ParentSelect groups={groups} value={newParent} onChange={setNewParent} />
        </div>
        <Button type="submit" loading={busy && !pendingDelete} disabled={!newName.trim()}>
          Add
        </Button>
      </form>

      <ListImport
        kind="categories"
        items={categories}
        onDone={reload}
        importRows={async (rows) => {
          const { groups: g, categories: c } = await createCategories(rows)
          const parts = [g && `${g} new ${g === 1 ? 'group' : 'groups'}`, c && `${c} ${c === 1 ? 'category' : 'categories'}`].filter(Boolean)
          return `Added ${parts.join(' and ') || 'nothing new'}.`
        }}
      />

      {error && (
        <p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-danger">
          {error}
        </p>
      )}

      <div className="mt-3">
        {loading && !categories.length ? (
          <TableSkeleton columns={3} />
        ) : tree.length === 0 ? (
          <EmptyState icon={FolderTree} title="No categories yet" description="Add a group first, then subcategories inside it." />
        ) : (
          <div className="overflow-hidden rounded-xl border border-border bg-surface shadow-card">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Category</th>
                  <th className="w-24 sm:w-40">Products</th>
                  {isAdmin && <th className="w-24 text-right sm:w-28">Actions</th>}
                </tr>
              </thead>
              <tbody>
                {tree
                  .flatMap((group) => [group, ...group.children])
                  .map((c) => (
                    <CategoryRow
                      key={c.id}
                      category={c}
                      count={counts[c.id] ?? 0}
                      depth={c.parent_id ? 1 : 0}
                      groups={groups}
                      canMove={!c.children?.length}
                      canManage={isAdmin}
                      onSave={handleSave}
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
