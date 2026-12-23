import { useState } from 'react'
import { Check, LoaderCircle } from 'lucide-react'
import { Link, useLocation } from 'react-router-dom'
import { updateProduct } from '@/services/productService'
import { isInStock } from '@/utils/inventory'
import { optionsOf, priceText } from '@/utils/options'

// Small editors for the Products list, so everyday changes don't need the full form.
// Each saves on its own and then calls `onSaved` so the list can refresh.

const PLAIN_NUMBER = /^\d{1,9}(\.\d{1,2})?$/

// Price box: type a new price, then press Enter or tap away to save. Escape undoes.
// Products with options have several prices, so those are changed on the product page.
export function PriceEdit({ product, onSaved }) {
  const { search } = useLocation()
  const count = optionsOf(product).length
  if (!count) return <SinglePrice product={product} onSaved={onSaved} />
  return (
    <Link to={`/admin/products/${product.id}`} state={{ list: search.slice(1) }} className="block w-40 py-1.5 text-sm font-medium tabular-nums hover:text-brand xl:w-32 xl:py-0 xl:leading-tight">
      {priceText(product)}
      <span className="block text-xs font-normal text-ink-subtle">{count} options · Edit</span>
    </Link>
  )
}

function SinglePrice({ product, onSaved }) {
  const original = String(product.price)
  const [value, setValue] = useState(original)
  const [state, setState] = useState('idle') // idle | saving | saved
  const [error, setError] = useState('')

  async function save() {
    const text = value.trim()
    if (text === original || state === 'saving') return setValue(original)
    if (!PLAIN_NUMBER.test(text)) return setError('Use a plain number like 16500.')
    // The old ("was") price must stay above the price; it's changed on the product page.
    if (product.compare_at_price != null && Number(text) >= product.compare_at_price) {
      return setError(`Must be below the old price (${product.compare_at_price}). Change both on the product page.`)
    }

    setError('')
    setState('saving')
    try {
      await updateProduct(product.id, { price: Number(text) })
      setState('saved')
      setTimeout(() => setState((now) => (now === 'saved' ? 'idle' : now)), 2000)
      onSaved()
    } catch (err) {
      setState('idle')
      setError(err.message || 'Could not save. Try again.')
    }
  }

  return (
    // Wide enough for a 7-digit price at the 16px text touch screens use (index.css).
    <div className="w-40 xl:w-32">
      <div className="relative">
        <span className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-[11px] font-semibold text-ink-subtle">KES</span>
        <input
          value={value}
          inputMode="decimal"
          onChange={(e) => {
            setValue(e.target.value)
            setError('')
            if (state === 'saved') setState('idle')
          }}
          onFocus={(e) => e.target.select()}
          onBlur={save}
          onKeyDown={(e) => {
            if (e.key === 'Enter') e.currentTarget.blur()
            if (e.key === 'Escape') {
              setValue(original)
              setError('')
            }
          }}
          disabled={state === 'saving'}
          aria-label={`Price of ${product.name}`}
          aria-invalid={Boolean(error)}
          className="h-9 w-full rounded-lg border border-border bg-surface pr-7 pl-10 text-sm font-medium tabular-nums hover:border-border-strong focus:border-brand focus:ring-2 focus:ring-brand/15 focus:outline-none aria-invalid:border-danger xl:pointer-fine:h-8"
        />
        <span className="absolute top-1/2 right-2 -translate-y-1/2" aria-live="polite">
          {state === 'saving' && <LoaderCircle className="size-4 animate-spin text-brand" aria-label="Saving" />}
          {state === 'saved' && <Check className="size-4 text-brand" aria-label="Saved" />}
        </span>
      </div>
      {error && <p className="mt-1 text-xs text-danger">{error}</p>}
    </div>
  )
}

// In stock / out of stock switch. Saves straight away.
export function StockSwitch({ product, onSaved }) {
  const [on, setOn] = useState(isInStock(product))
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  async function toggle() {
    const next = !on
    setOn(next) // show it at once; put it back if saving fails
    setSaving(true)
    setError('')
    try {
      // Back in stock with every option out: they all come back, or the switch would do nothing.
      const options = optionsOf(product)
      const restock = next && options.length > 0 && !options.some((o) => o.is_available)
      await updateProduct(product.id, {
        is_available: next,
        ...(restock && { options: options.map((o) => ({ ...o, is_available: true })) }),
      })
      onSaved()
    } catch (err) {
      setOn(!next)
      setError(err.message || 'Could not save.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div>
      <button
        type="button"
        role="switch"
        aria-checked={on}
        aria-label={`${product.name} in stock`}
        onClick={toggle}
        disabled={saving}
        className="group -my-2 flex items-center gap-2 py-2 text-xs font-medium whitespace-nowrap disabled:opacity-60"
      >
        <span className={`relative h-5 w-9 shrink-0 rounded-full transition ${on ? 'bg-brand' : 'bg-border-strong'}`}>
          <span className={`absolute top-0.5 left-0.5 size-4 rounded-full bg-white shadow transition ${on ? 'translate-x-4' : ''}`} />
        </span>
        <span className={`xl:max-2xl:sr-only ${on ? 'text-brand' : 'text-danger'}`}>{on ? 'In stock' : 'Out of stock'}</span>
      </button>
      {error && <p className="mt-1 text-xs text-danger">{error}</p>}
    </div>
  )
}
