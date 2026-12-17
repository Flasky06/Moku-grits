import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowUpToLine, ChevronDown, ChevronUp, CircleCheck, GripVertical, RotateCcw, Save } from 'lucide-react'
import { StatusBadge } from '@/components/admin/Badges'
import Button from '@/components/admin/Button'
import PageHeader from '@/components/admin/PageHeader'
import Spinner from '@/components/admin/Spinner'
import ProductImage from '@/components/product/ProductImage'
import { useAllProducts, useCategories } from '@/hooks/useCatalogue'
import { saveProductOrder } from '@/services/productService'

const byPosition = (a, b) => (a.position ?? Infinity) - (b.position ?? Infinity)

// Move the item at `from` to index `to`.
function move(list, from, to) {
  if (to < 0 || to >= list.length || from === to) return list
  const next = [...list]
  const [item] = next.splice(from, 1)
  next.splice(to, 0, item)
  return next
}

// Admin → Products → Arrange: set the order customers see in the shop.
// Drag a row by its handle (mouse or finger), or use the arrow buttons, then Save.
export default function AdminArrangeProductsPage() {
  const { products, loading, reload } = useAllProducts()
  const { categories } = useCategories()
  const categoryName = Object.fromEntries(categories.map((c) => [c.id, c.name]))

  const [order, setOrder] = useState(null) // null = unchanged, as saved
  const [dragId, setDragId] = useState(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(false)
  const rowRefs = useRef(new Map())

  const savedList = [...products].sort(byPosition)
  const list = order ?? savedList
  const dirty = Boolean(order) && order.some((p, i) => p.id !== savedList[i]?.id)

  function change(next) {
    setOrder(next)
    setSaved(false)
    setError('')
  }

  // Dragging: follow the pointer over the whole window so the row can be dropped
  // anywhere; scroll the page when the pointer nears the top or bottom edge.
  useEffect(() => {
    if (!dragId) return undefined

    function onMove(e) {
      const y = e.clientY
      if (y < 90) window.scrollBy(0, -14)
      else if (y > window.innerHeight - 90) window.scrollBy(0, 14)

      setOrder((items) => {
        if (!items) return items
        const from = items.findIndex((p) => p.id === dragId)
        // New index = how many of the other rows sit above the pointer.
        const to = items.filter((p) => {
          if (p.id === dragId) return false
          const box = rowRefs.current.get(p.id)?.getBoundingClientRect()
          return box && box.top + box.height / 2 < y
        }).length
        return to === from ? items : move(items, from, to)
      })
    }
    function onUp() {
      setDragId(null)
    }

    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onUp)
    return () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onUp)
    }
  }, [dragId])

  // Warn before leaving the page with unsaved changes.
  useEffect(() => {
    if (!dirty) return undefined
    const warn = (e) => e.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])

  async function handleSave() {
    setSaving(true)
    setError('')
    try {
      await saveProductOrder(list.map((p) => p.id))
      await reload()
      setOrder(null)
      setSaved(true)
    } catch (err) {
      setError(err.message || 'Could not save the order. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  const iconButton =
    'flex size-9 items-center justify-center rounded-lg text-ink-muted hover:bg-surface-raised hover:text-ink disabled:pointer-events-none disabled:opacity-30'

  return (
    <>
      <PageHeader
        title="Arrange products"
        description="Drag products into the order customers see in the shop. The top one shows first."
        actions={
          <>
            <Button to="/admin/products" variant="secondary" icon={ArrowLeft}>
              Products
            </Button>
            {dirty && (
              <Button variant="ghost" icon={RotateCcw} onClick={() => change(null)} disabled={saving}>
                Undo changes
              </Button>
            )}
            <Button icon={Save} onClick={handleSave} loading={saving} disabled={!dirty}>
              Save order
            </Button>
          </>
        }
      />

      {error && <p className="mb-4 rounded-xl bg-danger/10 px-4 py-3 text-sm text-danger">{error}</p>}
      {saved && !dirty && (
        <p className="mb-4 flex items-center gap-2 rounded-xl bg-brand-soft px-4 py-3 text-sm font-medium text-brand">
          <CircleCheck className="size-4" aria-hidden="true" /> Order saved. The shop now shows products in this order.
        </p>
      )}

      {loading && !products.length ? (
        <Spinner />
      ) : (
        <ol className={`divide-y divide-border overflow-hidden rounded-2xl border border-border bg-surface shadow-card ${dragId ? 'select-none' : ''}`}>
          {list.map((p, i) => {
            const dragging = p.id === dragId
            return (
              <li
                key={p.id}
                ref={(el) => (el ? rowRefs.current.set(p.id, el) : rowRefs.current.delete(p.id))}
                className={`flex items-center gap-2 py-2 pr-2 pl-1 sm:gap-3 sm:pr-4 ${
                  dragging ? 'relative z-10 bg-brand-soft shadow-lg ring-2 ring-brand' : 'bg-surface'
                }`}
              >
                <button
                  type="button"
                  aria-label={`Drag ${p.name}`}
                  title="Drag to move"
                  onPointerDown={(e) => {
                    e.preventDefault()
                    setOrder((current) => current ?? list) // drag works on a copy of the list
                    setSaved(false)
                    setError('')
                    setDragId(p.id)
                  }}
                  className={`flex h-12 w-9 shrink-0 touch-none items-center justify-center rounded-lg text-ink-subtle hover:bg-surface-raised hover:text-ink ${
                    dragging ? 'cursor-grabbing' : 'cursor-grab'
                  }`}
                >
                  <GripVertical className="size-5" />
                </button>
                <span className="w-7 shrink-0 text-center text-sm font-semibold text-ink-subtle tabular-nums">{i + 1}</span>
                <ProductImage src={p.image_url} alt="" className="size-11 shrink-0 rounded-lg border border-border" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold">{p.name}</span>
                  <span className="flex items-center gap-2 text-xs text-ink-subtle">
                    <span className="truncate">{categoryName[p.category_id] ?? 'Uncategorised'}</span>
                    {p.status !== 'active' && <StatusBadge status={p.status} />}
                  </span>
                </span>
                <span className="flex shrink-0 items-center">
                  <button type="button" onClick={() => change(move(list, i, 0))} disabled={i === 0} className={`${iconButton} hidden sm:flex`} aria-label={`Move ${p.name} to the top`} title="Move to top">
                    <ArrowUpToLine className="size-4" />
                  </button>
                  <button type="button" onClick={() => change(move(list, i, i - 1))} disabled={i === 0} className={iconButton} aria-label={`Move ${p.name} up`} title="Move up">
                    <ChevronUp className="size-4" />
                  </button>
                  <button type="button" onClick={() => change(move(list, i, i + 1))} disabled={i === list.length - 1} className={iconButton} aria-label={`Move ${p.name} down`} title="Move down">
                    <ChevronDown className="size-4" />
                  </button>
                </span>
              </li>
            )
          })}
        </ol>
      )}

      {dirty && (
        <div className="sticky bottom-4 mt-4 flex items-center justify-between gap-3 rounded-2xl border border-border bg-surface p-3 shadow-lg">
          <p className="text-sm text-ink-muted">You have unsaved changes.</p>
          <Button icon={Save} onClick={handleSave} loading={saving}>
            Save order
          </Button>
        </div>
      )}
    </>
  )
}
