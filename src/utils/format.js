import { env } from '@/config/env'

const currencyFormatter = new Intl.NumberFormat('en-KE', {
  style: 'currency',
  currency: env.currency,
  currencyDisplay: 'code',
  maximumFractionDigits: 0,
})

export function formatPrice(amount) {
  return currencyFormatter.format(Number(amount) || 0)
}

// Splits a price into currency code and amount so they can be styled separately.
export function priceParts(amount) {
  const parts = currencyFormatter.formatToParts(Number(amount) || 0)
  return {
    currency: parts.find((p) => p.type === 'currency')?.value ?? env.currency,
    amount: parts
      .filter((p) => p.type !== 'currency' && p.type !== 'literal')
      .map((p) => p.value)
      .join(''),
  }
}
