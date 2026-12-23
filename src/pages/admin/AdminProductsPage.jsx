import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowDownUp, CircleAlert, CircleCheck, CircleDashed, Copy, FileSpreadsheet, ImagePlus, LayoutGrid, Package, Pencil, Plus, Trash2 } from 'lucide-react'
import { StatusBadge } from '@/components/admin/Badges'
import Button from '@/components/admin/Button'
import ConfirmDialog from '@/components/admin/ConfirmDialog'
import { Select } from '@/components/admin/FormControls'
import PageHeader from '@/components/admin/PageHeader'
import { PriceEdit, StockSwitch } from '@/components/admin/QuickEdit'
import Spinner from '@/components/admin/Spinner'
import StatCard from '@/components/admin/StatCard'
import { ACCENT } from '@/utils/accents'
import ProductImage from '@/components/product/ProductImage'
import CategoryOptions from '@/components/ui/CategoryOptions'
import EmptyState from '@/components/ui/EmptyState'
import SearchInput from '@/components/ui/SearchInput'
import { useAuth } from '@/context/AuthContext'
import { useAllProducts, useCategories } from '@/hooks/useCatalogue'
import { activateProducts, deleteProduct, duplicateProduct } from '@/services/productService'
import { withDescendants } from '@/utils/categories'
import { isOutOfStock, summarizeInventory } from '@/utils/inventory'

const VIEW_FILTERS = {
  all: () => true,
  active: (p) => p.status === 'active',
  draft: (p) => p.status !== 'active',
  'out-of-stock': isOutOfStock,
}

// `onDelete` is omitted for staff, who can add and edit but not delete.
function RowActions({ product, onDuplicate, onDelete, busy }) {
  const button = 'flex size-9 items-center justify-center rounded-lg text-ink-muted hover:bg-surface-raised hover:text-ink disabled:opacity-40'
  return (
    <div className="flex items-center justify-end gap-1">
      <Link to={`/admin/products/${product.id}`} className={button} aria-label={`Edit ${product.name}`}>
        <Pencil className="size-4" />
      </Link>
      <button type="button" onClick={() => onDuplicate(product)} disabled={busy} className={button} aria-label={`Duplicate ${product.name}`}>
        <Copy className="size-4" />
      </button>
      {onDelete && (
        <button type="button" onClick={() => onDelete(product)} disabled={busy} className={`${button} hover:text-danger`} aria-label={`Delete ${product.name}`}>
          <Trash2 className="size-4" />
        </button>
      )}
    </div>
  )
}

// Tick box for making several drafts active at once (Drafts view only).
function PickBox({ product, picked, onToggle }) {
  return (
    <input
      type="checkbox"
      checked={picked}
      onChange={() => onToggle(product.id)}
      aria-label={`Select ${product.name}`}
      className="size-5 shrink-0 cursor-pointer accent-brand"
    />
  )
}

export default function AdminProductsPage() {
  const { isAdmin } = useAuth()
  const [params, setParams] = useSearchParams()
  const view = VIEW_FILTERS[params.get('view')] ? params.get('view') : 'all'
  const categoryId = params.get('category') ?? ''
  const [search, setSearch] = useState('')
  const [pendingDelete, setPendingDelete] = useState(null)
  const [busyId, setBusyId] = useState(null)
  const [error, setError] = useState('')
  const [picked, setPicked] = useState(() => new Set()) // ids of ticked drafts
  const [confirmActivate, setConfirmActivate] = useState(false)
  const [activating, setActivating] = useState(false)

  const { products, loading, reload } = useAllProducts()
  const { categories } = useCategories()
  const categoryName = useMemo(() => Object.fromEntries(categories.map((c) => [c.id, c.name])), [categories])
  // Filtering by a group includes its subcategories.
  const categoryIds = withDescendants(categories, categoryId)
  const stats = summarizeInventory(products)

  const term = search.trim().toLowerCase()
  // Listed in shop order (Position), so the owner sees what customers see.
  const visible = [...products].sort((a, b) => (a.position ?? Infinity) - (b.position ?? Infinity)).filter(
    (p) =>
      VIEW_FILTERS[view](p) &&
      (!categoryId || (categoryId === 'none' ? !p.category_id : categoryIds.includes(p.category_id))) &&
      (!term || p.name.toLowerCase().includes(term)),
  )

  // Ticks only count for drafts on screen, so a hidden one is never made active by accident.
  const picking = view === 'draft' && visible.length > 0
  const pickedNow = picking ? visible.filter((p) => picked.has(p.id)) : []
  const pickedWithoutPhoto = pickedNow.filter((p) => !p.image_url).length
  const allPicked = picking && pickedNow.length === visible.length
  const needPhoto = products.filter((p) => !p.image_url).length

  function togglePick(id) {
    setPicked((current) => {
      const next = new Set(current)
      if (!next.delete(id)) next.add(id)
      return next
    })
  }

  async function handleActivate() {
    setActivating(true)
    setError('')
    try {
      await activateProducts(pickedNow.map((p) => p.id))
      setPicked(new Set())
      reload()
    } catch (err) {
      setError(err.message || 'Could not make them active. Please try again.')
    } finally {
      setActivating(false)
      setConfirmActivate(false)
    }
  }

  function setParam(key, value) {
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        if (value && value !== 'all') next.set(key, value)
        else next.delete(key)
        return next
      },
      { replace: true },
    )
  }

  async function handleDuplicate(product) {
    setBusyId(product.id)
    setError('')
    try {
      await duplicateProduct(product)
      reload()
    } catch (err) {
      setError(err.message)
    } finally {
      setBusyId(null)
    }
  }

  async function confirmDelete() {
    setBusyId(pendingDelete.id)
    setError('')
    try {
      await deleteProduct(pendingDelete)
      reload()
      setPendingDelete(null)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusyId(null)
    }
  }

  return (
    <>
      <PageHeader
        title="Products"
        description="Manage your inventory and catalogue"
        actions={
          <>
            <Button to="/admin/products/arrange" variant="secondary" icon={ArrowDownUp}>
              Arrange
            </Button>
            <Button to="/admin/products/import" variant="secondary" icon={FileSpreadsheet}>
              Import
            </Button>
            <Button to="/admin/products/new" icon={Plus}>
              Add product
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        <StatCard icon={LayoutGrid} label="All products" value={stats.total} highlight={view === 'all'} onClick={() => setParam('view', 'all')} />
        <StatCard icon={CircleCheck} accent={ACCENT.teal} label="Active" value={stats.active} active={view === 'active'} onClick={() => setParam('view', 'active')} />
        <StatCard icon={CircleDashed} accent={ACCENT.blue} label="Drafts" value={stats.drafts} active={view === 'draft'} onClick={() => setParam('view', 'draft')} />
        <StatCard
          icon={CircleAlert}
          accent={ACCENT.magenta} label="Out of stock"
          value={stats.outOfStock}
          active={view === 'out-of-stock'}
          onClick={() => setParam('view', 'out-of-stock')}
        />
      </div>

      <div className="mt-6 flex flex-col gap-2 rounded-2xl border border-border bg-surface p-2 shadow-card sm:flex-row">
        <div className="flex-1">
          <SearchInput value={search} onChange={setSearch} placeholder="Search products…" />
        </div>
        <Select value={categoryId} onChange={(e) => setParam('category', e.target.value)} className="h-13 sm:w-52" aria-label="Filter by category">
          <option value="">All categories</option>
          <CategoryOptions categories={categories} filter />
          <option value="none">Uncategorised</option>
        </Select>
      </div>

      {error && (
        <p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-danger">
          {error}
        </p>
      )}

      {needPhoto > 0 && (
        <Link
          to="/admin/products/photos"
          className="mt-4 flex items-center gap-2 rounded-xl bg-brand-soft px-4 py-3 text-sm font-medium text-brand hover:underline"
        >
          <ImagePlus className="size-4 shrink-0" aria-hidden="true" />
          {needPhoto} {needPhoto === 1 ? 'product needs' : 'products need'} a photo. Add photos
        </Link>
      )}

      {picking && (
        <div className="sticky top-18 z-10 mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-surface p-3 shadow-card lg:top-4">
          <label className="flex cursor-pointer items-center gap-3 text-sm font-medium">
            <input
              type="checkbox"
              checked={allPicked}
              onChange={() => setPicked(allPicked ? new Set() : new Set(visible.map((p) => p.id)))}
              className="size-5 cursor-pointer accent-brand"
            />
            {pickedNow.length ? `${pickedNow.length} selected` : 'Select all drafts'}
          </label>
          <Button size="sm" icon={CircleCheck} disabled={!pickedNow.length} onClick={() => setConfirmActivate(true)}>
            Make active
          </Button>
        </div>
      )}

      <div className="mt-4">
        {loading && !products.length ? (
          <div className="flex justify-center py-20">
            <Spinner />
          </div>
        ) : visible.length === 0 ? (
          <EmptyState
            icon={Package}
            title={products.length ? 'No products match' : 'No products yet'}
            description={products.length ? 'Try a different search or filter.' : 'Add your first product to start selling.'}
            action={!products.length && <Button to="/admin/products/new" icon={Plus}>Add product</Button>}
          />
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-border bg-surface shadow-card">
            {/* Desktop table */}
            <table className="hidden w-full text-sm xl:table">
              <thead>
                <tr className="border-b border-border text-left text-[11px] font-semibold tracking-wider text-ink-subtle uppercase">
                  <th className="w-14 py-3.5 pl-5 text-center" title={picking ? undefined : 'Position in shop (1 shows first)'}>
                    {picking ? <span className="sr-only">Select</span> : '#'}
                  </th>
                  <th className="px-3 py-3.5">Product</th>
                  <th className="px-3 py-3.5">Status</th>
                  <th className="px-3 py-3.5">Stock</th>
                  <th className="px-3 py-3.5">Price</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {visible.map((p) => (
                  <tr key={p.id} className="hover:bg-surface-muted/60">
                    <td className="py-3 pl-5 text-center font-semibold text-ink-subtle tabular-nums">
                      {picking ? <PickBox product={p} picked={picked.has(p.id)} onToggle={togglePick} /> : p.position}
                    </td>
                    <td className="px-3 py-3">
                      <Link to={`/admin/products/${p.id}`} className="flex items-center gap-3.5">
                        <ProductImage src={p.image_url} alt="" className="size-12 shrink-0 rounded-xl border border-border" />
                        <span className="min-w-0">
                          <span className="block truncate font-semibold">{p.name}</span>
                          <span className="text-xs text-ink-subtle">{categoryName[p.category_id] ?? 'Uncategorised'}</span>
                        </span>
                      </Link>
                    </td>
                    <td className="px-3 py-3">
                      <StatusBadge status={p.status} />
                    </td>
                    <td className="px-3 py-3">
                      <StockSwitch key={p.id} product={p} onSaved={reload} />
                    </td>
                    <td className="px-3 py-3">
                      <PriceEdit key={p.id} product={p} onSaved={reload} />
                    </td>
                    <td className="px-5 py-3">
                      <RowActions product={p} onDuplicate={handleDuplicate} onDelete={isAdmin ? setPendingDelete : undefined} busy={busyId === p.id} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Mobile list */}
            <ul className="divide-y divide-border xl:hidden">
              {visible.map((p) => (
                <li key={p.id} className="p-3">
                  <div className="flex items-center gap-3">
                    {picking && <PickBox product={p} picked={picked.has(p.id)} onToggle={togglePick} />}
                    <Link to={`/admin/products/${p.id}`} className="flex min-w-0 flex-1 items-center gap-3">
                      <ProductImage src={p.image_url} alt="" className="size-14 shrink-0 rounded-xl border border-border" />
                      <span className="min-w-0 flex-1">
                        <span className="line-clamp-2 text-sm font-semibold">
                          {p.position != null && <span className="mr-1.5 text-ink-subtle tabular-nums">#{p.position}</span>}
                          {p.name}
                        </span>
                        <span className="mt-1 flex">
                          <StatusBadge status={p.status} />
                        </span>
                      </span>
                    </Link>
                    <RowActions product={p} onDuplicate={handleDuplicate} onDelete={isAdmin ? setPendingDelete : undefined} busy={busyId === p.id} />
                  </div>
                  <div className={`mt-2 flex flex-wrap items-start gap-x-4 gap-y-2 ${picking ? 'pl-8' : ''}`}>
                    <PriceEdit key={p.id} product={p} onSaved={reload} />
                    <div className="pt-2">
                      <StockSwitch key={p.id} product={p} onSaved={reload} />
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <ConfirmDialog
        open={confirmActivate}
        title={`Make ${pickedNow.length} ${pickedNow.length === 1 ? 'product' : 'products'} active?`}
        message={
          pickedWithoutPhoto
            ? `Customers will see them straight away. ${pickedWithoutPhoto} of them ${pickedWithoutPhoto === 1 ? 'has' : 'have'} no photo yet.`
            : 'Customers will see them straight away.'
        }
        confirmLabel="Make active"
        confirmVariant="primary"
        loading={activating}
        onConfirm={handleActivate}
        onCancel={() => setConfirmActivate(false)}
      />

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="Delete product?"
        message={pendingDelete && `“${pendingDelete.name}” will be removed from your store permanently. This can’t be undone.`}
        loading={busyId === pendingDelete?.id}
        onConfirm={confirmDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </>
  )
}
