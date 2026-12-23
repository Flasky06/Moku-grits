import { formatPrice } from '@/utils/format'

// A product can come in options with their own prices, e.g. Storage: 128GB / 256GB.
//   variation: what the choice is ("Storage"), a name from Admin → Variations
//   options:   [{ name, price, compare_at_price, is_available }]
// The product's own price always equals its main option's (set when saving), so sorting,
// the price filter and discounts work without knowing about options.

export const MAX_OPTIONS = 12

export const optionsOf = (product) => product.options ?? []

// The cheapest option in stock, or the cheapest of all when none is.
export function mainOption(options) {
  const inStock = options.filter((o) => o.is_available)
  return (inStock.length ? inStock : options).reduce((best, o) => (!best || o.price < best.price ? o : best), null)
}

export const hasPriceRange = (product) => new Set(optionsOf(product).map((o) => o.price)).size > 1

// "KES 18,500", or "From KES 18,500" when options have different prices.
export const priceText = (product) => `${hasPriceRange(product) ? 'From ' : ''}${formatPrice(product.price)}`

// The product as the customer sees it with one option picked.
export function withOption(product, option) {
  if (!option) return product
  return {
    ...product,
    price: option.price,
    compare_at_price: option.compare_at_price,
    is_available: product.is_available && option.is_available,
    options: [],
  }
}
