import { env } from '@/config/env'
import { formatPrice } from '@/utils/format'

function buildLink(message) {
  const number = env.whatsappNumber.replace(/\D/g, '')
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`
}

export function productUrl(product) {
  return `${window.location.origin}/products/${product.slug}`
}

export function orderLink(product, color = '') {
  return buildLink(
    `Hi ${env.storeName}, I'd like to order:\n\n` +
      `${product.name}\n` +
      (color ? `Colour: ${color}\n` : '') +
      `Price: ${formatPrice(product.price)}\n\n` +
      productUrl(product),
  )
}

export function enquiryLink(product) {
  return buildLink(`Hi ${env.storeName}, I have a question about ${product.name}.\n\n${productUrl(product)}`)
}

export function generalEnquiryLink() {
  return buildLink(`Hi ${env.storeName}, I have an enquiry.`)
}
