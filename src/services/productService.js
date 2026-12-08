import { supabase } from '@/lib/supabase'
import { mockStore } from '@/data/mockStore'
import { deleteProductImage } from '@/services/storageService'
import { isInStock } from '@/utils/inventory'
import { uniqueSlug } from '@/utils/slug'

const TABLE = 'products'
// Every read includes the brand name (products.brand_id → brands) and the colours
// (product_colors → colors).
const SELECT = '*, brand_ref:brands(name), color_refs:product_colors(position, color:colors(id, name))'

// Columns an admin may write. Anything else in a payload is ignored.
const EDITABLE_FIELDS = [
  'name',
  'slug',
  'brand_id',
  'description',
  'price',
  'compare_at_price',
  'category_id',
  'image_url',
  'image_path',
  'gallery',
  'specs',
  'key_features',
  'in_the_box',
  'material',
  'warranty_type',
  'warranty_period',
  'video_url',
  'is_available',
  'is_featured',
  'status',
]

export const SORT_OPTIONS = [
  { value: 'featured', label: 'Featured' },
  { value: 'newest', label: 'Newest' },
  { value: 'price-asc', label: 'Price: low to high' },
  { value: 'price-desc', label: 'Price: high to low' },
  { value: 'discount', label: 'Biggest discount' },
  { value: 'name-asc', label: 'Name: A–Z' },
  { value: 'name-desc', label: 'Name: Z–A' },
]

const discount = (p) => (p.compare_at_price > p.price ? (p.compare_at_price - p.price) / p.compare_at_price : 0)
const byName = (a, b) => a.name.localeCompare(b.name)

const sorters = {
  featured: (a, b) => Number(b.is_featured) - Number(a.is_featured) || byName(a, b),
  newest: (a, b) => new Date(b.created_at) - new Date(a.created_at),
  'price-asc': (a, b) => a.price - b.price,
  'price-desc': (a, b) => b.price - a.price,
  discount: (a, b) => discount(b) - discount(a) || byName(a, b),
  'name-asc': byName,
  'name-desc': (a, b) => byName(b, a),
}

// Out-of-stock items always sink below available ones, whatever the sort.
const withStockFirst = (sort) => (a, b) => Number(isInStock(b)) - Number(isInStock(a)) || sort(a, b)

// Postgres numeric can arrive as strings; normalise once here. `brand` and `colors` are
// names, so the shop, filters and WhatsApp messages don't need to know about the links.
function normalize(p) {
  const { brand_ref, color_refs, ...rest } = p
  const linked = color_refs ? [...color_refs].sort((a, b) => a.position - b.position).map((r) => r.color).filter(Boolean) : null
  return {
    ...rest,
    brand: brand_ref?.name ?? rest.brand ?? '',
    price: Number(p.price),
    compare_at_price: p.compare_at_price == null ? null : Number(p.compare_at_price),
    gallery: Array.isArray(p.gallery) ? p.gallery : [],
    specs: Array.isArray(p.specs) ? p.specs : [],
    colors: linked ? linked.map((c) => c.name) : (rest.colors ?? []),
    color_ids: linked ? linked.map((c) => c.id) : (rest.color_ids ?? []),
    key_features: Array.isArray(p.key_features) ? p.key_features : [],
    in_the_box: Array.isArray(p.in_the_box) ? p.in_the_box : [],
  }
}

// Demo mode: attach brand and colour names, as the database joins do.
function demoProducts() {
  const brands = Object.fromEntries(mockStore.brands.map((b) => [b.id, b.name]))
  const colors = Object.fromEntries(mockStore.colors.map((c) => [c.id, c.name]))
  return mockStore.products.map((p) => {
    const color_ids = (p.color_ids ?? []).filter((id) => colors[id])
    return normalize({ ...p, brand: brands[p.brand_id] ?? '', color_ids, colors: color_ids.map((id) => colors[id]) })
  })
}

// Replaces a product's colours with `colorIds`, keeping their order.
async function saveColors(productId, colorIds) {
  const { error } = await supabase.from('product_colors').delete().eq('product_id', productId)
  if (error) throw error
  if (!colorIds.length) return
  const rows = colorIds.map((color_id, position) => ({ product_id: productId, color_id, position }))
  const { error: insertError } = await supabase.from('product_colors').insert(rows)
  if (insertError) throw insertError
}

function pickEditable(input) {
  return Object.fromEntries(EDITABLE_FIELDS.filter((k) => k in input).map((k) => [k, input[k]]))
}

const isPublic = (p) => p.status === 'active'

function matches(p, term) {
  const t = term.toLowerCase()
  return [p.name, p.brand, p.description].some((field) => (field ?? '').toLowerCase().includes(t))
}

// When searching, products whose name matches come before brand/description-only matches.
function rankByName(products, term) {
  if (!term) return products
  const t = term.toLowerCase()
  const nameHit = (p) => (p.name.toLowerCase().includes(t) ? 1 : 0)
  return products.sort((a, b) => nameHit(b) - nameHit(a))
}

/* ---------- Storefront (active products only) ---------- */

/**
 * @param {{ categoryIds?: string[], search?: string, featured?: boolean, sort?: string }} [filters]
 * `categoryIds` matches any of the given categories (a group plus its subcategories).
 */
export async function getProducts(filters = {}) {
  const term = filters.search?.trim() ?? ''
  const sort = withStockFirst(sorters[filters.sort] ?? sorters.featured)

  if (!supabase) {
    const list = demoProducts().filter(
      (p) =>
        isPublic(p) &&
        (!filters.categoryIds?.length || filters.categoryIds.includes(p.category_id)) &&
        (!filters.featured || p.is_featured) &&
        (!term || matches(p, term)),
    )
    return rankByName(list.sort(sort), term)
  }

  let query = supabase.from(TABLE).select(SELECT).eq('status', 'active')
  if (filters.categoryIds?.length) query = query.in('category_id', filters.categoryIds)
  if (filters.featured) query = query.eq('is_featured', true)
  if (term) {
    const pattern = `%${term.replace(/[%_,()]/g, '')}%`
    // Brand names live in their own table: find matching brands first.
    const { data: brandHits, error: brandError } = await supabase.from('brands').select('id').ilike('name', pattern)
    if (brandError) throw brandError
    const byBrand = brandHits.length ? `,brand_id.in.(${brandHits.map((b) => b.id).join(',')})` : ''
    query = query.or(`name.ilike.${pattern},description.ilike.${pattern}${byBrand}`)
  }

  const { data, error } = await query
  if (error) throw error
  return rankByName(data.map(normalize).sort(sort), term)
}

export async function getProductBySlug(slug) {
  if (!supabase) return demoProducts().find((p) => p.slug === slug && isPublic(p)) ?? null

  const { data, error } = await supabase.from(TABLE).select(SELECT).eq('slug', slug).eq('status', 'active').maybeSingle()
  if (error) throw error
  return data && normalize(data)
}

/* ---------- Admin (all products; writes protected by RLS) ---------- */

export async function getAllProducts() {
  if (!supabase) return demoProducts().sort(sorters.newest)

  const { data, error } = await supabase.from(TABLE).select(SELECT).order('created_at', { ascending: false })
  if (error) throw error
  return data.map(normalize)
}

export async function getProductById(id) {
  if (!supabase) return demoProducts().find((p) => p.id === id) ?? null

  const { data, error } = await supabase.from(TABLE).select(SELECT).eq('id', id).maybeSingle()
  if (error) throw error
  return data && normalize(data)
}

async function takenSlugs(excludeId) {
  if (!supabase) return mockStore.products.filter((p) => p.id !== excludeId).map((p) => p.slug)

  let query = supabase.from(TABLE).select('slug')
  if (excludeId) query = query.neq('id', excludeId)
  const { data, error } = await query
  if (error) throw error
  return data.map((r) => r.slug)
}

export async function createProduct(input) {
  const values = pickEditable(input)
  values.slug = uniqueSlug(values.slug || values.name, await takenSlugs())

  if (!supabase) {
    const now = new Date().toISOString()
    const product = { image_url: null, image_path: null, ...values, color_ids: input.color_ids ?? [], id: crypto.randomUUID(), created_at: now, updated_at: now }
    mockStore.setProducts([product, ...mockStore.products])
    return demoProducts().find((p) => p.id === product.id)
  }

  const { data, error } = await supabase.from(TABLE).insert(values).select('id').single()
  if (error) throw error
  await saveColors(data.id, input.color_ids ?? [])
  return getProductById(data.id)
}

export async function updateProduct(id, input) {
  const values = pickEditable(input)
  if ('slug' in values || 'name' in values) {
    values.slug = uniqueSlug(values.slug || values.name, await takenSlugs(id))
  }

  if (!supabase) {
    let updated = null
    mockStore.setProducts(
      mockStore.products.map((p) =>
        p.id === id
          ? (updated = { ...p, ...values, ...('color_ids' in input && { color_ids: input.color_ids }), updated_at: new Date().toISOString() })
          : p,
      ),
    )
    if (!updated) throw new Error('Product not found')
    return demoProducts().find((p) => p.id === id)
  }

  const { error } = await supabase.from(TABLE).update(values).eq('id', id)
  if (error) throw error
  if ('color_ids' in input) await saveColors(id, input.color_ids)
  return getProductById(id)
}

export async function deleteProduct(product) {
  if (!supabase) {
    mockStore.setProducts(mockStore.products.filter((p) => p.id !== product.id))
  } else {
    const { error } = await supabase.from(TABLE).delete().eq('id', product.id)
    if (error) throw error
  }
  // Remove the main photo and any gallery photos from storage.
  await Promise.all([product.image_path, ...(product.gallery ?? []).map((g) => g.path)].map(deleteProductImage))
}

// Copies a product as a draft. Photo files are shared, so the copy gets no image paths
// (deleting the copy must not delete the original's files).
export async function duplicateProduct(product) {
  return createProduct({
    ...product,
    name: `${product.name} (copy)`,
    slug: `${product.slug}-copy`,
    image_path: null,
    gallery: (product.gallery ?? []).map((g) => ({ url: g.url, path: null })),
    status: 'draft',
    is_featured: false,
  })
}
