import { formatPrice, priceParts } from '@/utils/format'
import { hasPriceRange, priceText } from '@/utils/options'

// Cards use a regular-weight price; the product page keeps a bold headline price.
const sizes = {
  sm: { currency: 'text-[10px] font-medium', amount: 'text-base font-medium', old: 'text-xs' },
  lg: { currency: 'text-xs font-medium', amount: 'text-2xl font-semibold', old: 'text-base' },
}

// Small currency code + amount, in near-black ink. Discounted items also show
// the "was" price crossed out (the magenta % badge marks the sale).
export default function PriceTag({ product, size = 'sm' }) {
  const onSale = product.compare_at_price > product.price
  const { currency, amount } = priceParts(product.price)
  const s = sizes[size]

  return (
    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
      <p className="inline-flex items-baseline gap-0.5 leading-none text-ink">
        <span className="sr-only">{priceText(product)}</span>
        {hasPriceRange(product) && (
          <span className="mr-0.5 text-xs text-ink-muted" aria-hidden="true">
            From
          </span>
        )}
        <span className={`text-green-700 ${s.currency}`} aria-hidden="true">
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
