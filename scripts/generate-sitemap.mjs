// Writes dist/sitemap.xml after `vite build`: the home page, each category
// that has products, and every active product. Search engines read it via robots.txt.
//
// It reads the live catalogue from Supabase at build time, so products added later
// appear after the next deploy (any push to main). If Supabase can't be reached,
// it writes a sitemap with just the home page rather than failing the build.

import { writeFileSync } from 'node:fs'
import { loadEnv } from 'vite'

const SITE = 'https://mokugrits.com'
const OUT = 'dist/sitemap.xml'

// Same variables the app uses: from .env.local locally, from the build settings on Cloudflare.
const env = { ...loadEnv('production', process.cwd(), 'VITE_'), ...process.env }
const supabaseUrl = env.VITE_SUPABASE_URL
const anonKey = env.VITE_SUPABASE_ANON_KEY

const escapeXml = (s) =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[c])

const day = (iso) => (iso ? iso.slice(0, 10) : undefined)

// Read as an anonymous visitor, so only what the public can see (active products) is listed.
async function read(table, select) {
  const res = await fetch(`${supabaseUrl}/rest/v1/${table}?select=${select}`, {
    headers: { apikey: anonKey, Authorization: `Bearer ${anonKey}` },
  })
  if (!res.ok) throw new Error(`${table}: HTTP ${res.status}`)
  return res.json()
}

async function catalogueUrls() {
  const [products, categories] = await Promise.all([
    read('products', 'slug,category_id,updated_at&status=eq.active&order=position.asc'),
    read('categories', 'id,slug,parent_id'),
  ])

  // A category is listed when it, or one of its subcategories, has products.
  const used = new Set(products.map((p) => p.category_id))
  for (const c of categories) if (used.has(c.id) && c.parent_id) used.add(c.parent_id)

  const latest = products.map((p) => p.updated_at).sort().at(-1)
  return [
    { loc: `${SITE}/`, lastmod: day(latest), priority: '1.0' },
    ...categories.filter((c) => used.has(c.id)).map((c) => ({ loc: `${SITE}/?category=${c.slug}`, priority: '0.7' })),
    ...products.map((p) => ({ loc: `${SITE}/products/${p.slug}`, lastmod: day(p.updated_at), priority: '0.8' })),
  ]
}

let urls
try {
  if (!supabaseUrl || !anonKey) throw new Error('Supabase variables are not set')
  urls = await catalogueUrls()
} catch (error) {
  console.warn(`sitemap: ${error.message}. Writing the home page only.`)
  urls = [{ loc: `${SITE}/`, priority: '1.0' }]
}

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

writeFileSync(OUT, xml)
console.log(`sitemap: ${urls.length} pages written to ${OUT}`)
