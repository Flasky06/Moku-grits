import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowDownUp, ArrowRight, CircleAlert, CircleCheck, CircleDashed, ExternalLink, LayoutGrid, Plus, RotateCcw, TriangleAlert } from 'lucide-react'
import Button from '@/components/admin/Button'
import ConfirmDialog from '@/components/admin/ConfirmDialog'
import PageHeader from '@/components/admin/PageHeader'
import StatCard from '@/components/admin/StatCard'
import { ACCENT } from '@/utils/accents'
import ProductImage from '@/components/product/ProductImage'
import StockStatus from '@/components/product/StockStatus'
import { isSupabaseConfigured } from '@/config/env'
import { mockStore } from '@/data/mockStore'
import { clearCategoryCache } from '@/services/categoryService'
import { useAuth } from '@/context/AuthContext'
import { useAllProducts } from '@/hooks/useCatalogue'
import { formatPrice } from '@/utils/format'
import { isOutOfStock, summarizeInventory } from '@/utils/inventory'

function greeting(hour) {
  if (hour < 12) return 'Good morning'
  if (hour < 17) return 'Good afternoon'
  return 'Good evening'
}

function Panel({ title, action, children }) {
  return (
    <section className="min-w-0 overflow-hidden rounded-2xl border border-border bg-surface shadow-card">
      <div className="flex items-center justify-between border-b border-border px-5 py-4">
        <h2 className="text-sm font-semibold">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  )
}

export default function AdminDashboardPage() {
  const { products, reload } = useAllProducts()
  const { profile } = useAuth()
  const firstName = (profile?.full_name || profile?.username || '').split(' ')[0]
  // Read the clock once when the page opens.
  const [now] = useState(() => new Date())
  const today = now.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })
  const [confirmReset, setConfirmReset] = useState(false)
  const stats = summarizeInventory(products)

  // Active products customers can see but can't order.
  const needsAttention = products.filter((p) => p.status === 'active' && isOutOfStock(p)).slice(0, 6)
  const recent = products.slice(0, 5)

  return (
    <>
      <PageHeader
        title={`${greeting(now.getHours())}${firstName ? `, ${firstName}` : ''}`}
        description={`${today} · Here’s how your shop looks today.`}
        actions={
          <>
            <Button to="/admin/products/arrange" variant="secondary" icon={ArrowDownUp}>
              Arrange
            </Button>
            <Button href="/" target="_blank" rel="noreferrer" variant="secondary" icon={ExternalLink}>
              View store
            </Button>
            <Button to="/admin/products/new" icon={Plus}>
              Add product
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        <StatCard icon={LayoutGrid} label="All products" value={stats.total} highlight />
        <StatCard icon={CircleCheck} accent={ACCENT.teal} label="Active" value={stats.active} />
        <StatCard icon={CircleDashed} accent={ACCENT.blue} label="Drafts" value={stats.drafts} />
        <StatCard icon={CircleAlert} accent={ACCENT.magenta} label="Out of stock" value={stats.outOfStock} />
      </div>

      <div className="mt-6 grid gap-5 lg:grid-cols-2">
        <Panel
          title="Needs attention"
          action={
            <Link to="/admin/products?view=out-of-stock" className="flex items-center gap-1 text-xs font-semibold text-brand">
              View all <ArrowRight className="size-3.5" />
            </Link>
          }
        >
          {needsAttention.length === 0 ? (
            <p className="flex items-center gap-2 px-5 py-8 text-sm text-ink-muted">
              <CircleCheck className="size-4 text-brand" /> All active products are in stock.
            </p>
          ) : (
            <ul className="divide-y divide-border">
              {needsAttention.map((p) => (
                <li key={p.id}>
                  <Link to={`/admin/products/${p.id}`} className="flex items-center gap-3 px-5 py-3 hover:bg-surface-muted/60">
                    <ProductImage src={p.image_url} alt="" className="size-10 shrink-0 rounded-lg border border-border" />
                    <span className="min-w-0 flex-1 truncate text-sm font-medium">{p.name}</span>
                    <StockStatus product={p} variant="pill" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel
          title="Recently added"
          action={
            <Link to="/admin/products" className="flex items-center gap-1 text-xs font-semibold text-brand">
              All products <ArrowRight className="size-3.5" />
            </Link>
          }
        >
          <ul className="divide-y divide-border">
            {recent.map((p) => (
              <li key={p.id}>
                <Link to={`/admin/products/${p.id}`} className="flex items-center gap-3 px-5 py-3 hover:bg-surface-muted/60">
                  <ProductImage src={p.image_url} alt="" className="size-10 shrink-0 rounded-lg border border-border" />
                  <span className="min-w-0 flex-1 truncate text-sm font-medium">{p.name}</span>
                  <span className="text-sm font-semibold tabular-nums">{formatPrice(p.price)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Panel>
      </div>

      {!isSupabaseConfigured && (
        <div className="mt-6 flex flex-col gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 sm:flex-row sm:items-center sm:justify-between">
          <p className="flex gap-2">
            <TriangleAlert className="mt-0.5 size-4 shrink-0" />
            Demo mode: changes are stored in this browser only. Add Supabase keys to go live.
          </p>
          <Button variant="secondary" size="sm" icon={RotateCcw} onClick={() => setConfirmReset(true)}>
            Reset demo data
          </Button>
        </div>
      )}

      <ConfirmDialog
        open={confirmReset}
        title="Reset demo data?"
        message="All demo products and categories go back to the original sample catalogue."
        confirmLabel="Reset"
        onConfirm={() => {
          mockStore.reset()
          clearCategoryCache()
          setConfirmReset(false)
          reload()
        }}
        onCancel={() => setConfirmReset(false)}
      />
    </>
  )
}
