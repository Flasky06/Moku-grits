// Runs after `vite build`. Reads the live catalogue from Supabase and writes:
//  - dist/sitemap.xml: the home page, each category that has products, every active product
//  - dist/products/<slug>.html: a copy of the app's page with that product's title,
//    description, photo and structured data already in it. WhatsApp, Facebook and Bing
//    read these without running JavaScript; the app then loads as normal on top.
//
// Products added later appear after the next deploy (any push to main). Until then their
// links still work, with the shop's general preview. If Supabase can't be reached, only
// the home page is written to the sitemap and the build still succeeds.

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { loadEnv } from 'vite'
import { INFO_PAGES, SITE_URL, pageTitle, productDescription, productJsonLd, productTitle, productUrl } from '../src/seo/meta.js'

// Same variables the app uses: from .env.local locally, from the build settings on Cloudflare.
const env = { ...loadEnv('production', process.cwd(), 'VITE_'), ...process.env }
const supabaseUrl = env.VITE_SUPABASE_URL
const anonKey = env.VITE_SUPABASE_ANON_KEY

const SAFE_SLUG = /^[a-z0-9][a-z0-9-]*$/

const escapeXml = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[c])
const day = (iso) => (iso ? iso.slice(0, 10) : undefined)

// Read as an anonymous visitor, so only what the public can see (active products) is used.
async function read(table, query) {
  const res = await fetch(`${supabaseUrl}/rest/v1/${table}?${query}`, {
    headers: { apikey: anonKey, Authorization: `Bearer ${anonKey}` },
  })
  if (!res.ok) throw new Error(`${table}: HTTP ${res.status}`)
  return res.json()
}

async function loadCatalogue() {
  if (!supabaseUrl || !anonKey) throw new Error('Supabase variables are not set')
  const [rows, categories] = await Promise.all([
    read(
      'products',
      'select=slug,name,price,description,image_url,gallery,is_available,category_id,updated_at,brand_ref:brands(name)&status=eq.active&order=position.asc',
    ),
    read('categories', 'select=id,slug,parent_id'),
  ])
  const products = rows
    .filter((p) => SAFE_SLUG.test(p.slug))
    .map(({ brand_ref, ...p }) => ({ ...p, brand: brand_ref?.name ?? null }))
  return { products, categories }
}

function writeSitemap({ products, categories }) {
  // A category is listed when it, or one of its subcategories, has products.
  const used = new Set(products.map((p) => p.category_id))
  for (const c of categories) if (used.has(c.id) && c.parent_id) used.add(c.parent_id)

  const latest = products.map((p) => p.updated_at).sort().at(-1)
  const urls = [
    { loc: `${SITE_URL}/`, lastmod: day(latest), priority: '1.0' },
    ...Object.values(INFO_PAGES).map((p) => ({ loc: `${SITE_URL}${p.path}`, priority: '0.5' })),
    ...categories.filter((c) => used.has(c.id)).map((c) => ({ loc: `${SITE_URL}/?category=${c.slug}`, priority: '0.7' })),
    ...products.map((p) => ({ loc: productUrl(p), lastmod: day(p.updated_at), priority: '0.8' })),
  ]

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
  .map(
    ({ loc, lastmod, priority }) =>
      `  <url><loc>${escapeXml(loc)}</loc>${lastmod ? `<lastmod>${lastmod}</lastmod>` : ''}<priority>${priority}</priority></url>`,
  )
  .join('\n')}
</urlset>
`
  writeFileSync('dist/sitemap.xml', xml)
  return urls.length
}

// Swaps one tag in the page's <head>; fails loudly if index.html no longer has it.
function swap(html, pattern, replacement) {
  if (!pattern.test(html)) throw new Error(`index.html is missing ${pattern}`)
  return html.replace(pattern, () => replacement)
}

// Title, description, address and preview tags for one page.
function withMeta(template, { title, description, url, type = 'website', image }) {
  let html = template
  html = swap(html, /<title>[^<]*<\/title>/, `<title>${title}</title>`)
  html = swap(html, /<meta name="description" content="[^"]*" \/>/, `<meta name="description" content="${description}" />`)
  html = swap(html, /<link rel="canonical" href="[^"]*" \/>/, `<link rel="canonical" href="${url}" />`)
  html = swap(html, /<meta property="og:type" content="[^"]*" \/>/, `<meta property="og:type" content="${type}" />`)
  html = swap(html, /<meta property="og:title" content="[^"]*" \/>/, `<meta property="og:title" content="${title}" />`)
  html = swap(html, /<meta property="og:description" content="[^"]*" \/>/, `<meta property="og:description" content="${description}" />`)
  html = swap(html, /<meta property="og:url" content="[^"]*" \/>/, `<meta property="og:url" content="${url}" />`)
  if (image) html = swap(html, /<meta property="og:image" content="[^"]*" \/>/, `<meta property="og:image" content="${image}" />`)
  return html
}

function productPage(template, product) {
  // `<` is escaped so text in a description can never end the script tag early.
  const data = JSON.stringify(productJsonLd(product)).replace(/</g, '\\u003c')
  const html = withMeta(template, {
    title: escapeXml(productTitle(product)),
    description: escapeXml(productDescription(product)),
    url: escapeXml(productUrl(product)),
    type: 'product',
    image: product.image_url ? escapeXml(product.image_url) : null,
  })
  // Same id the app's <Seo> uses, so it replaces this rather than adding a second copy.
  return html.replace('</head>', `    <script type="application/ld+json" id="page-structured-data">${data}</script>\n  </head>`)
}

function writeProductPages(products) {
  const template = readFileSync('dist/index.html', 'utf8')
  mkdirSync('dist/products', { recursive: true })
  for (const product of products) writeFileSync(`dist/products/${product.slug}.html`, productPage(template, product))
  return products.length
}

// Help pages (Contact us, How to order): same idea, so their link previews are right.
// Written before Supabase is read, so they're there even if it can't be reached.
function writeInfoPages() {
  const template = readFileSync('dist/index.html', 'utf8')
  for (const p of Object.values(INFO_PAGES)) {
    const html = withMeta(template, { title: escapeXml(pageTitle(p.title)), description: escapeXml(p.description), url: `${SITE_URL}${p.path}` })
    writeFileSync(`dist${p.path}.html`, html)
  }
}
writeInfoPages()

try {
  const catalogue = await loadCatalogue()
  const pages = writeProductPages(catalogue.products)
  const listed = writeSitemap(catalogue)
  console.log(`seo: ${listed} pages in sitemap.xml, ${pages} product pages pre-built`)
} catch (error) {
  // A missing tag in index.html is a real mistake: stop the build so it gets fixed.
  if (error.message.startsWith('index.html')) throw error
  console.warn(`seo: ${error.message}. Writing a sitemap with the home page only.`)
  writeSitemap({ products: [], categories: [] })
}
