import { isInStock } from '@/utils/inventory'

// "In stock" / "Out of stock", used by the storefront and the admin.
// variant="dot": coloured dot + text (product page). variant="pill": compact badge (admin lists).
export default function StockStatus({ product, variant = 'dot', className = '' }) {
  const inStock = isInStock(product)
  const text = inStock ? 'In stock' : 'Out of stock'

  if (variant === 'pill') {
    return (
      <span
        className={`inline-flex rounded-lg px-2.5 py-1 text-xs font-semibold whitespace-nowrap ${
          inStock ? 'bg-brand-soft text-brand' : 'bg-red-50 text-danger'
        } ${className}`}
      >
        {text}
      </span>
    )
  }

  return (
    <p className={`flex items-center gap-2 text-sm font-semibold ${inStock ? 'text-accent-teal-strong' : 'text-danger'} ${className}`}>
      <span className={`size-2 rounded-full ${inStock ? 'bg-accent-teal' : 'bg-danger'}`} aria-hidden="true" />
      {text}
    </p>
  )
}
