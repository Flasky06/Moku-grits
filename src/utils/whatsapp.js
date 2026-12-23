import { env } from '@/config/env'
import { formatPrice } from '@/utils/format'

// `choice`: the option picked, e.g. { label: 'Storage', name: '256GB' }.
const choiceLine = (choice) => (choice ? `${choice.label}: ${choice.name}\n` : '')

function buildLink(message) {
  const number = env.whatsappNumber.replace(/\D/g, '')
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`
}

export function productUrl(product) {
  return `${window.location.origin}/products/${product.slug}`
}

export function orderLink(product, color = '', choice = null) {
  return buildLink(
    `Hi ${env.storeName}, I'd like to order:\n\n` +
      `${product.name}\n` +
      choiceLine(choice) +
      (color ? `Colour: ${color}\n` : '') +
      `Price: ${formatPrice(product.price)}\n\n` +
      productUrl(product),
  )
}

export function enquiryLink(product, choice = null) {
  return buildLink(`Hi ${env.storeName}, I have a question about ${product.name}${choice ? ` (${choice.name})` : ''}.\n\n${productUrl(product)}`)
}

export function generalEnquiryLink() {
  return buildLink(`Hi ${env.storeName}, I have an enquiry.`)
}
