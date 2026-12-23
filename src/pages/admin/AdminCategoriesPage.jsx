import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Check, FolderTree, Pencil, Plus, Trash2, X } from 'lucide-react'
import Button from '@/components/admin/Button'
import ConfirmDialog from '@/components/admin/ConfirmDialog'
import ListImport from '@/components/admin/ListImport'
import { Select, TextInput } from '@/components/admin/FormControls'
import PageHeader from '@/components/admin/PageHeader'
import Spinner from '@/components/admin/Spinner'
import EmptyState from '@/components/ui/EmptyState'
import { useAuth } from '@/context/AuthContext'
import { useAllProducts, useCategories } from '@/hooks/useCatalogue'
import { createCategories, createCategory, deleteCategory, updateCategory } from '@/services/categoryService'
import { buildCategoryTree, childrenOf, topLevel } from '@/utils/categories'

const iconButton = 'flex size-9 shrink-0 items-center justify-center rounded-lg text-ink-muted hover:bg-surface-raised hover:text-ink'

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
      <form onSubmit={handleSave} className={`flex flex-wrap items-center gap-2 px-4 py-3 sm:px-5 ${depth ? 'sm:pl-12' : ''}`}>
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
    <div className={`flex items-center gap-3 px-4 py-3 sm:px-5 ${depth ? 'pl-8 sm:pl-12' : 'bg-surface-muted/60'}`}>
      <div className="min-w-0 flex-1">
        <p className={`truncate ${depth ? 'text-sm' : 'font-semibold'}`}>{category.name}</p>
        <Link to={`/admin/products?category=${category.id}`} className="-my-2 inline-block py-2 text-xs text-ink-subtle hover:text-brand">
          {count} {count === 1 ? 'product' : 'products'}
        </Link>
      </div>
      {canManage && (
        <>
          <button type="button" onClick={startEditing} className={iconButton} aria-label={`Edit ${category.name}`}>
            <Pencil className="size-4" />
          </button>
          <button type="button" onClick={() => onDelete(category)} className={`${iconButton} hover:text-danger`} aria-label={`Delete ${category.name}`}>
            <Trash2 className="size-4" />
          </button>
        </>
      )}
    </div>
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
      <PageHeader title="Categories" description="Groups and their subcategories, as shown in the shop menu" />

      <form onSubmit={handleAdd} className="flex flex-col gap-2 rounded-2xl border border-border bg-surface p-2 shadow-card sm:flex-row">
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
        <Button type="submit" icon={Plus} loading={busy && !pendingDelete} disabled={!newName.trim()}>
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

      <div className="mt-4 space-y-4">
        {loading && !categories.length ? (
          <div className="flex justify-center py-20">
            <Spinner />
          </div>
        ) : tree.length === 0 ? (
          <EmptyState icon={FolderTree} title="No categories yet" description="Add a group first, then subcategories inside it." />
        ) : (
          tree.map((group) => (
            <section key={group.id} className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-surface shadow-card">
              <CategoryRow
                category={group}
                count={counts[group.id] ?? 0}
                depth={0}
                groups={groups}
                canMove={!group.children.length}
                canManage={isAdmin}
                onSave={handleSave}
                onDelete={requestDelete}
                busy={busy}
              />
              {group.children.map((c) => (
                <CategoryRow
                  key={c.id}
                  category={c}
                  count={counts[c.id] ?? 0}
                  depth={1}
                  groups={groups}
                  canMove
                  canManage={isAdmin}
                  onSave={handleSave}
                  onDelete={requestDelete}
                  busy={busy}
                />
              ))}
            </section>
          ))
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
