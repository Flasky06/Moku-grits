import { formatPrice, priceParts } from '@/utils/format'

// Cards use a regular-weight price; the product page keeps a bold headline price.
const sizes = {
  sm: { currency: 'text-[10px] font-medium', amount: 'text-base font-medium', old: 'text-xs' },
  lg: { currency: 'text-sm font-semibold', amount: 'text-3xl font-extrabold tracking-tight', old: 'text-base' },
}

// Small currency code + amount. Discounted items show the price in red with the
// "was" price crossed out.
export default function PriceTag({ product, size = 'sm' }) {
  const onSale = product.compare_at_price > product.price
  const { currency, amount } = priceParts(product.price)
  const s = sizes[size]

  return (
    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
      <p className={`inline-flex items-baseline gap-0.5 leading-none ${onSale ? 'text-sale' : 'text-brand'}`}>
        <span className="sr-only">{formatPrice(product.price)}</span>
        <span className={s.currency} aria-hidden="true">
          {currency}
        </span>
        <span className={`tabular-nums ${s.amount}`} aria-hidden="true">
          {amount}
        </span>
      </p>
      {onSale && (
        <span className={`text-ink-subtle tabular-nums line-through ${s.old}`}>
          <span className="sr-only">Was </span>
          {formatPrice(product.compare_at_price)}
        </span>
      )}
    </div>
  )
}
