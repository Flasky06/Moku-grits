import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowDownUp, CircleAlert, CircleCheck, CircleDashed, Copy, LayoutGrid, Package, Pencil, Plus, Trash2 } from 'lucide-react'
import { StatusBadge } from '@/components/admin/Badges'
import Button from '@/components/admin/Button'
import ConfirmDialog from '@/components/admin/ConfirmDialog'
import { Select } from '@/components/admin/FormControls'
import PageHeader from '@/components/admin/PageHeader'
import Spinner from '@/components/admin/Spinner'
import StatCard from '@/components/admin/StatCard'
import { ACCENT } from '@/utils/accents'
import ProductImage from '@/components/product/ProductImage'
import StockStatus from '@/components/product/StockStatus'
import CategoryOptions from '@/components/ui/CategoryOptions'
import EmptyState from '@/components/ui/EmptyState'
import SearchInput from '@/components/ui/SearchInput'
import { useAuth } from '@/context/AuthContext'
import { useAllProducts, useCategories } from '@/hooks/useCatalogue'
import { deleteProduct, duplicateProduct } from '@/services/productService'
import { withDescendants } from '@/utils/categories'
import { formatPrice } from '@/utils/format'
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

export default function AdminProductsPage() {
  const { isAdmin } = useAuth()
  const [params, setParams] = useSearchParams()
  const view = VIEW_FILTERS[params.get('view')] ? params.get('view') : 'all'
  const categoryId = params.get('category') ?? ''
  const [search, setSearch] = useState('')
  const [pendingDelete, setPendingDelete] = useState(null)
  const [busyId, setBusyId] = useState(null)
  const [error, setError] = useState('')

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
          <CategoryOptions categories={categories} />
          <option value="none">Uncategorised</option>
        </Select>
      </div>

      {error && (
        <p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-danger">
          {error}
        </p>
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
                  <th className="w-14 py-3.5 pl-5 text-center" title="Position in shop (1 shows first)">#</th>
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
                    <td className="py-3 pl-5 text-center font-semibold text-ink-subtle tabular-nums">{p.position}</td>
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
                      <StockStatus product={p} variant="pill" />
                    </td>
                    <td className="px-3 py-3 font-semibold whitespace-nowrap tabular-nums">{formatPrice(p.price)}</td>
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
                <li key={p.id} className="flex items-center gap-3 p-3">
                  <Link to={`/admin/products/${p.id}`} className="flex min-w-0 flex-1 items-center gap-3">
                    <ProductImage src={p.image_url} alt="" className="size-14 shrink-0 rounded-xl border border-border" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold">
                        {p.position != null && <span className="mr-1.5 text-ink-subtle tabular-nums">#{p.position}</span>}
                        {p.name}
                      </span>
                      <span className="text-sm tabular-nums">{formatPrice(p.price)}</span>
                      <span className="mt-1 flex flex-wrap gap-1.5">
                        <StatusBadge status={p.status} />
                        <StockStatus product={p} variant="pill" />
                      </span>
                    </span>
                  </Link>
                  <RowActions product={p} onDuplicate={handleDuplicate} onDelete={isAdmin ? setPendingDelete : undefined} busy={busyId === p.id} />
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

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
