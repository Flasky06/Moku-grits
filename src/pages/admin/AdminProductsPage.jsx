import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Package } from 'lucide-react'
import { StatusBadge } from '@/components/admin/Badges'
import Button from '@/components/admin/Button'
import ConfirmDialog from '@/components/admin/ConfirmDialog'
import { Select } from '@/components/admin/FormControls'
import PageHeader from '@/components/admin/PageHeader'
import { PriceEdit, StockSwitch } from '@/components/admin/QuickEdit'
import RowActions from '@/components/admin/RowActions'
import TablePages from '@/components/admin/TablePages'
import TableSkeleton from '@/components/admin/TableSkeleton'
import ProductImage from '@/components/product/ProductImage'
import CategoryOptions from '@/components/ui/CategoryOptions'
import EmptyState from '@/components/ui/EmptyState'
import SearchInput from '@/components/ui/SearchInput'
import { useAuth } from '@/context/AuthContext'
import { useAllProducts, useCategories } from '@/hooks/useCatalogue'
import { useTablePagesInUrl } from '@/hooks/useTablePages'
import { activateProducts, deleteProduct } from '@/services/productService'
import { withDescendants } from '@/utils/categories'
import { isOutOfStock, summarizeInventory } from '@/utils/inventory'

const VIEW_FILTERS = {
  all: () => true,
  active: (p) => p.status === 'active',
  draft: (p) => p.status !== 'active',
  'out-of-stock': isOutOfStock,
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
  // { [category id]: { main, sub } }. `sub` is empty for products placed straight in a main category.
  const placeOf = useMemo(() => {
    const byId = Object.fromEntries(categories.map((c) => [c.id, c]))
    return Object.fromEntries(
      categories.map((c) => {
        const parent = byId[c.parent_id]
        return [c.id, parent ? { main: parent.name, sub: c.name } : { main: c.name, sub: '' }]
      }),
    )
  }, [categories])
  // Filtering by a group includes its subcategories.
  const categoryIds = withDescendants(categories, categoryId)
  const stats = summarizeInventory(products)
  const tabs = [
    { id: 'all', label: 'All', count: stats.total },
    { id: 'active', label: 'Active', count: stats.active },
    { id: 'draft', label: 'Drafts', count: stats.drafts },
    { id: 'out-of-stock', label: 'Out of stock', count: stats.outOfStock },
  ]

  const term = search.trim().toLowerCase()
  // Listed in shop order (Position), so the owner sees what customers see.
  const visible = [...products].sort((a, b) => (a.position ?? Infinity) - (b.position ?? Infinity)).filter(
    (p) =>
      VIEW_FILTERS[view](p) &&
      (!categoryId || (categoryId === 'none' ? !p.category_id : categoryIds.includes(p.category_id))) &&
      (!term || p.name.toLowerCase().includes(term)),
  )

  const pages = useTablePagesInUrl(visible)
  // Handed to the edit page, so it comes back to the same tab and page.
  const listState = { list: params.toString() }

  // Ticks only count for drafts in this list (all its pages), so a filtered-out one is never made active by accident.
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
        next.delete('page')
        return next
      },
      { replace: true },
    )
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
        actions={
          <>
            <Button to="/admin/products/arrange" variant="secondary">
              Arrange
            </Button>
            <Button to="/admin/products/import" variant="secondary">
              Import
            </Button>
            <Button to="/admin/products/new">
              Add product
            </Button>
          </>
        }
      />

      {/* Tabs, search and category in one block above the list. */}
      <div className="rounded-xl border border-border bg-surface shadow-card xl:flex">
        <div role="group" aria-label="Show" className="flex overflow-x-auto border-b border-border px-1 scrollbar-none sm:px-2 xl:shrink-0 xl:border-b-0">
          {tabs.map(({ id, label, count }) => (
            <button
              key={id}
              type="button"
              onClick={() => setParam('view', id)}
              aria-pressed={view === id}
              className={`relative flex flex-auto items-center justify-center gap-1 px-1 py-3 text-[13px] whitespace-nowrap transition sm:flex-none sm:gap-1.5 sm:px-4 sm:text-sm ${
                view === id
                  ? 'font-semibold text-brand after:absolute after:inset-x-2 after:-bottom-px after:h-0.5 after:rounded-full after:bg-brand'
                  : 'font-medium text-ink-muted hover:text-ink'
              }`}
            >
              {label}
              <span className={`rounded-full px-1.5 text-xs tabular-nums ${view === id ? 'bg-brand-soft' : 'bg-surface-raised'}`}>{count}</span>
            </button>
          ))}
        </div>
        <div className="flex flex-col gap-2 p-2 sm:flex-row xl:flex-1">
          <div className="flex-1">
            <SearchInput
              value={search}
              onChange={(value) => {
                setSearch(value)
                if (pages.page > 1) pages.setPage(1)
              }}
              placeholder="Search products…"
            />
          </div>
          <Select value={categoryId} onChange={(e) => setParam('category', e.target.value)} className="h-11 sm:w-52 xl:h-9" aria-label="Filter by category">
            <option value="">All categories</option>
            <CategoryOptions categories={categories} filter />
            <option value="none">Uncategorised</option>
          </Select>
        </div>
      </div>

      {error && (
        <p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-danger">
          {error}
        </p>
      )}

      {needPhoto > 0 && (
        <Link
          to="/admin/products/photos"
          className="mt-3 block rounded-xl bg-brand-soft px-4 py-2 text-sm font-medium text-brand hover:underline"
        >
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
          <Button size="sm" disabled={!pickedNow.length} onClick={() => setConfirmActivate(true)}>
            Make active
          </Button>
        </div>
      )}

      <div className="mt-3">
        {loading && !products.length ? (
          <TableSkeleton columns={7} />
        ) : visible.length === 0 ? (
          <EmptyState
            icon={Package}
            title={products.length ? 'No products match' : 'No products yet'}
            description={products.length ? 'Try a different search or filter.' : 'Add your first product to start selling.'}
            action={!products.length && <Button to="/admin/products/new">Add product</Button>}
          />
        ) : (
          <div className="overflow-hidden rounded-xl border border-border bg-surface shadow-card">
            {/* Desktop table */}
            <table className="data-table hidden xl:table">
              <thead>
                <tr>
                  <th className="w-12 text-center" title={picking ? undefined : 'Position in shop (1 shows first)'}>
                    {picking ? <span className="sr-only">Select</span> : '#'}
                  </th>
                  <th>Product</th>
                  <th className="w-33 2xl:w-48">Category</th>
                  <th className="w-33 2xl:w-48">Subcategory</th>
                  <th className="w-21">Status</th>
                  <th className="w-22 2xl:w-37">In stock</th>
                  <th className="w-38">Price</th>
                  <th className="w-24 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {pages.items.map((p) => (
                  <tr key={p.id} className="hover:bg-surface-muted/60">
                    <td className="text-center text-ink-subtle tabular-nums">
                      {picking ? <PickBox product={p} picked={picked.has(p.id)} onToggle={togglePick} /> : p.position}
                    </td>
                    <td>
                      <Link to={`/admin/products/${p.id}`} state={listState} className="flex items-center gap-2.5" title={p.name}>
                        <ProductImage src={p.image_url} alt="" className="size-8 shrink-0 rounded-md border border-border" />
                        <span className="line-clamp-2 leading-tight wrap-break-word">{p.name}</span>
                      </Link>
                    </td>
                    <td className="text-[13px] leading-tight wrap-break-word text-ink-muted">
                      {placeOf[p.category_id]?.main ?? <span className="text-danger">None</span>}
                    </td>
                    <td className="text-[13px] leading-tight wrap-break-word text-ink-muted">
                      {placeOf[p.category_id]?.sub || <span className="text-ink-subtle">—</span>}
                    </td>
                    <td>
                      <StatusBadge status={p.status} />
                    </td>
                    <td>
                      <StockSwitch key={p.id} product={p} onSaved={reload} />
                    </td>
                    <td>
                      <PriceEdit key={p.id} product={p} onSaved={reload} />
                    </td>
                    <td className="px-1">
                      <RowActions name={p.name} editTo={`/admin/products/${p.id}`} editState={listState} onDelete={isAdmin ? () => setPendingDelete(p) : undefined} busy={busyId === p.id} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Mobile list */}
            <ul className="divide-y divide-border xl:hidden">
              {pages.items.map((p) => (
                <li key={p.id} className="p-3">
                  <div className="flex items-center gap-3">
                    {picking && <PickBox product={p} picked={picked.has(p.id)} onToggle={togglePick} />}
                    <Link to={`/admin/products/${p.id}`} state={listState} className="shrink-0" tabIndex={-1} aria-hidden="true">
                      <ProductImage src={p.image_url} alt="" className="size-14 rounded-xl border border-border" />
                    </Link>
                    <div className="min-w-0 flex-1">
                      <Link to={`/admin/products/${p.id}`} state={listState} className="line-clamp-2 text-sm font-medium">
                        {p.position != null && <span className="mr-1.5 text-ink-subtle tabular-nums">#{p.position}</span>}
                        {p.name}
                      </Link>
                      <p className="mt-0.5 text-xs text-ink-subtle">
                        {placeOf[p.category_id] ? (
                          [placeOf[p.category_id].main, placeOf[p.category_id].sub].filter(Boolean).join(' › ')
                        ) : (
                          <span className="text-danger">No category</span>
                        )}
                      </p>
                      <div className="flex items-center justify-between gap-2">
                        <StatusBadge status={p.status} />
                        <RowActions name={p.name} editTo={`/admin/products/${p.id}`} editState={listState} onDelete={isAdmin ? () => setPendingDelete(p) : undefined} busy={busyId === p.id} />
                      </div>
                    </div>
                  </div>
                  <div className={`mt-1 flex flex-wrap items-start gap-x-4 gap-y-2 ${picking ? 'pl-8' : ''}`}>
                    <PriceEdit key={p.id} product={p} onSaved={reload} />
                    <div className="pt-2">
                      <StockSwitch key={p.id} product={p} onSaved={reload} />
                    </div>
                  </div>
                </li>
              ))}
            </ul>
            <TablePages pages={pages} />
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
