// Page titles, descriptions and structured data for search engines and link previews.
// Plain JavaScript with no app imports: the build script (scripts/generate-seo.mjs)
// uses the same functions to pre-build product pages, so both always agree.

export const SITE_URL = 'https://mokugrits.com'
export const SITE_NAME = 'Moku Grits'
export const DEFAULT_DESCRIPTION =
  'Moku Grits — phones, gadgets and accessories at Luthuli Junction, Nairobi. Free delivery in the CBD, cash on delivery. Order on WhatsApp.'
export const DEFAULT_IMAGE = `${SITE_URL}/brand/logo-stacked.png`

// Help pages. The app and the build script both read this, so the page, its link
// preview and the sitemap always agree.
export const INFO_PAGES = {
  about: {
    path: '/about',
    title: 'About us',
    description:
      'Moku Grits is a phone, gadget and accessories shop at Luthuli Junction, Nairobi CBD. Order on WhatsApp, free CBD delivery, cash on delivery.',
  },
  contact: {
    path: '/contact',
    title: 'Contact us',
    description:
      'Call, WhatsApp or visit Moku Grits at Obama Business Center, Luthuli Junction, Nairobi CBD. Opening hours, directions and map.',
  },
  howToOrder: {
    path: '/how-to-order',
    title: 'How to order',
    description:
      'Order phones, gadgets and accessories from Moku Grits in one WhatsApp message. Free delivery in Nairobi CBD and cash on delivery.',
  },
}

const DESCRIPTION_LENGTH = 155

// Removes the description editor's markup (**bold**, # headings, - bullets).
// A product without a description has null here.
function plain(text) {
  return (text ?? '')
    .replace(/\*\*/g, '')
    .replace(/^\s*(#+|[-*•])\s*/gm, '')
    .replace(/\s+/g, ' ')
    .trim()
}

function shorten(text, length = DESCRIPTION_LENGTH) {
  if (text.length <= length) return text
  const cut = text.slice(0, length - 1)
  return `${cut.slice(0, cut.lastIndexOf(' ')).replace(/[,.;:–-]+$/, '')}…`
}

const kes = (amount) => `KES ${Math.round(Number(amount)).toLocaleString('en-KE')}`

// Lowest and highest option price when they differ, else null. (No '@' imports here: the
// build script uses this file too.)
function priceRange(product) {
  const prices = (product.options ?? []).map((o) => Number(o.price))
  const [low, high] = [Math.min(...prices), Math.max(...prices)]
  return prices.length && low !== high ? { low, high } : null
}

export function pageTitle(title) {
  return title ? `${title} | ${SITE_NAME}` : `${SITE_NAME} — Phones, Gadgets & Accessories in Nairobi`
}

export function productTitle(product) {
  return pageTitle(product.name)
}

export function productDescription(product) {
  const text = plain(product.description)
  const lead = `${product.name} — ${priceRange(product) ? 'from ' : ''}${kes(product.price)} at ${SITE_NAME}, Nairobi.`
  return shorten(text ? `${lead} ${text}` : `${lead} Free CBD delivery, cash on delivery. Order on WhatsApp.`)
}

export const productUrl = (product) => `${SITE_URL}/products/${product.slug}`

// schema.org Product: lets Google show the price and stock under the search result.
export function productJsonLd(product) {
  const range = priceRange(product)
  const inStock = product.is_available && (!product.options?.length || product.options.some((o) => o.is_available))
  const images = [product.image_url, ...(product.gallery ?? []).map((g) => g.url)].filter(Boolean)
  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    url: productUrl(product),
    ...(images.length && { image: images }),
    ...(product.description && { description: shorten(plain(product.description), 500) }),
    ...(product.brand && { brand: { '@type': 'Brand', name: product.brand } }),
    offers: {
      url: productUrl(product),
      ...(range
        ? { '@type': 'AggregateOffer', lowPrice: range.low.toFixed(2), highPrice: range.high.toFixed(2), offerCount: product.options.length }
        : { '@type': 'Offer', price: Number(product.price).toFixed(2) }),
      priceCurrency: 'KES',
      availability: inStock ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
      seller: { '@type': 'Organization', name: SITE_NAME },
    },
  }
}
