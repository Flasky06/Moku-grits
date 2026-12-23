import { supabase } from '@/lib/supabase'
import { mockStore } from '@/data/mockStore'
import { deleteProductImage } from '@/services/storageService'
import { isInStock } from '@/utils/inventory'
import { tidyName } from '@/utils/names'
import { uniqueSlug } from '@/utils/slug'

const TABLE = 'products'
// Every read includes the brand and variation names (products.brand_id → brands,
// products.variation_id → variations) and the colours
// (product_colors → colors).
const SELECT = '*, brand_ref:brands(name), variation_ref:variations(name), color_refs:product_colors(position, color:colors(id, name))'

// Columns an admin may write. Anything else in a payload is ignored.
const EDITABLE_FIELDS = [
  'name',
  'slug',
  'brand_id',
  'description',
  'price',
  'compare_at_price',
  'variation_id',
  'options',
  'category_id',
  'image_url',
  'image_path',
  'image_color_id',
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
  'position',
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
  // The owner's order (Admin → product → Position); 1 shows first.
  featured: (a, b) => (a.position ?? Infinity) - (b.position ?? Infinity) || byName(a, b),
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
  const { brand_ref, variation_ref, color_refs, ...rest } = p
  const linked = color_refs ? [...color_refs].sort((a, b) => a.position - b.position).map((r) => r.color).filter(Boolean) : null
  return {
    ...rest,
    brand: brand_ref?.name ?? rest.brand ?? '',
    variation: variation_ref?.name ?? rest.variation ?? '', // e.g. "Storage"
    price: Number(p.price),
    compare_at_price: p.compare_at_price == null ? null : Number(p.compare_at_price),
    options: (p.options ?? []).map((o) => ({
      ...o,
      price: Number(o.price),
      compare_at_price: o.compare_at_price == null ? null : Number(o.compare_at_price),
    })),
    gallery: Array.isArray(p.gallery) ? p.gallery : [],
    specs: Array.isArray(p.specs) ? p.specs : [],
    colors: linked ? linked.map((c) => c.name) : (rest.colors ?? []),
    color_ids: linked ? linked.map((c) => c.id) : (rest.color_ids ?? []),
    key_features: Array.isArray(p.key_features) ? p.key_features : [],
    in_the_box: Array.isArray(p.in_the_box) ? p.in_the_box : [],
  }
}

// Demo mode: attach brand and colour names, as the database joins do.
// Demo mode only: keep positions numbered 1..N in list order, like the database does.
const byPosition = (list) => [...list].sort((a, b) => (a.position ?? Infinity) - (b.position ?? Infinity))
const renumber = (list) => list.map((p, i) => ({ ...p, position: i + 1 }))
function moveTo(list, id, position) {
  const ordered = byPosition(list)
  const item = ordered.find((p) => p.id === id)
  const rest = ordered.filter((p) => p.id !== id)
  const index = Math.min(Math.max(Math.round(position) || 1, 1), ordered.length) - 1
  return renumber([...rest.slice(0, index), item, ...rest.slice(index)])
}

function demoProducts() {
  const brands = Object.fromEntries(mockStore.brands.map((b) => [b.id, b.name]))
  const variations = Object.fromEntries(mockStore.variations.map((v) => [v.id, v.name]))
  const colors = Object.fromEntries(mockStore.colors.map((c) => [c.id, c.name]))
  return mockStore.products.map((p) => {
    const color_ids = (p.color_ids ?? []).filter((id) => colors[id])
    return normalize({ ...p, brand: brands[p.brand_id] ?? '', variation: variations[p.variation_id] ?? '', color_ids, colors: color_ids.map((id) => colors[id]) })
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
  const values = Object.fromEntries(EDITABLE_FIELDS.filter((k) => k in input).map((k) => [k, input[k]]))
  if (values.name) values.name = tidyName(values.name)
  return values
}

const isPublic = (p) => p.status === 'active'

// Every word must be in the name, brand or options, in any order, so "redmi 256gb" finds
// the Redmi sold in 256GB. The description only counts when it has the whole phrase.
function matches(p, term) {
  const t = term.toLowerCase()
  if ((p.description ?? '').toLowerCase().includes(t)) return true
  const text = [p.name, p.brand, ...(p.options ?? []).map((o) => o.name)].join(' ').toLowerCase()
  return t.split(/\s+/).every((word) => text.includes(word))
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

  const wanted = (p) =>
    (!filters.categoryIds?.length || filters.categoryIds.includes(p.category_id)) &&
    (!filters.featured || p.is_featured) &&
    (!term || matches(p, term))

  if (!supabase) return rankByName(demoProducts().filter((p) => isPublic(p) && wanted(p)).sort(sort), term)

  // Searching looks through the whole shop here, so demo and live find the same products.
  if (term) return rankByName((await productsToSearch()).filter(wanted).sort(sort), term)

  let query = supabase.from(TABLE).select(SELECT).eq('status', 'active')
  if (filters.categoryIds?.length) query = query.in('category_id', filters.categoryIds)
  if (filters.featured) query = query.eq('is_featured', true)
  const { data, error } = await query
  if (error) throw error
  return data.map(normalize).sort(sort)
}

// Every active product, kept for a minute so typing a search doesn't download them again.
const SEARCH_LIST_AGE = 60_000
let searchList = null // { at, products: Promise }
function productsToSearch() {
  if (searchList && Date.now() - searchList.at < SEARCH_LIST_AGE) return searchList.products
  const products = supabase
    .from(TABLE)
    .select(SELECT)
    .eq('status', 'active')
    .then(({ data, error }) => {
      if (error) {
        searchList = null // let the next search retry
        throw error
      }
      return data.map(normalize)
    })
  searchList = { at: Date.now(), products }
  return products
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
    // New products go to the top (position 1), or to the position given.
    const added = renumber([product, ...byPosition(mockStore.products)])
    mockStore.setProducts(values.position ? moveTo(added, product.id, values.position) : added)
    return demoProducts().find((p) => p.id === product.id)
  }

  const { data, error } = await supabase.from(TABLE).insert(values).select('id').single()
  if (error) throw error
  await saveColors(data.id, input.color_ids ?? [])
  return getProductById(data.id)
}

/**
 * Adds many products at once (Admin → Products → Import). They are saved together:
 * if one can't be saved, none are. Returns their ids, and `colorsSaved: false` if the
 * products were saved but linking their colours failed.
 */
export async function createProducts(inputs) {
  const taken = await takenSlugs()
  const rows = inputs.map((input) => {
    const values = pickEditable(input)
    values.slug = uniqueSlug(values.name, taken)
    taken.push(values.slug)
    return values
  })

  if (!supabase) {
    const now = new Date().toISOString()
    const added = rows.map((values, i) => ({
      image_url: null,
      image_path: null,
      ...values,
      color_ids: inputs[i].color_ids ?? [],
      id: crypto.randomUUID(),
      created_at: now,
      updated_at: now,
    }))
    mockStore.setProducts(renumber([...byPosition(mockStore.products), ...added]))
    return { ids: added.map((p) => p.id), colorsSaved: true }
  }

  const { data, error } = await supabase.from(TABLE).insert(rows).select('id, slug')
  if (error) throw error

  const idBySlug = Object.fromEntries(data.map((r) => [r.slug, r.id]))
  const links = rows.flatMap((r, i) =>
    (inputs[i].color_ids ?? []).map((color_id, position) => ({ product_id: idBySlug[r.slug], color_id, position })),
  )
  const { error: colorError } = links.length ? await supabase.from('product_colors').insert(links) : {}
  return { ids: data.map((r) => r.id), colorsSaved: !colorError }
}

// Undo for an import: deletes the given products (admins only), photos included.
export async function deleteProductsById(ids) {
  const wanted = new Set(ids)
  for (const product of await getAllProducts()) if (wanted.has(product.id)) await deleteProduct(product)
}

// Shows several drafts in the shop at once.
export async function activateProducts(ids) {
  if (!supabase) {
    const wanted = new Set(ids)
    mockStore.setProducts(mockStore.products.map((p) => (wanted.has(p.id) ? { ...p, status: 'active' } : p)))
    return
  }
  // In batches, as the ids travel in the request address.
  for (let i = 0; i < ids.length; i += 100) {
    const { error } = await supabase.from(TABLE).update({ status: 'active' }).in('id', ids.slice(i, i + 100))
    if (error) throw error
  }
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
    if ('position' in values) mockStore.setProducts(moveTo(mockStore.products, id, values.position))
    return demoProducts().find((p) => p.id === id)
  }

  const { error } = await supabase.from(TABLE).update(values).eq('id', id)
  if (error) throw error
  if ('color_ids' in input) await saveColors(id, input.color_ids)
  return getProductById(id)
}

// Saves a whole new shop order (Admin → Products → Arrange): every product id, first to last.
export async function saveProductOrder(orderedIds) {
  if (!supabase) {
    const byId = new Map(mockStore.products.map((p) => [p.id, p]))
    if (orderedIds.length !== byId.size || !orderedIds.every((id) => byId.has(id))) {
      throw new Error('The list changed while you were arranging. Reload and try again.')
    }
    mockStore.setProducts(renumber(orderedIds.map((id) => byId.get(id))))
    return
  }

  const { error } = await supabase.rpc('reorder_products', { ordered_ids: orderedIds })
  if (error) throw error
}

export async function deleteProduct(product) {
  if (!supabase) {
    mockStore.setProducts(renumber(byPosition(mockStore.products.filter((p) => p.id !== product.id))))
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
  // The copy starts at the top (position 1), like any new product.
  const original = { ...product }
  delete original.position
  return createProduct({
    ...original,
    name: `${product.name} (copy)`,
    slug: `${product.slug}-copy`,
    image_path: null,
    gallery: (product.gallery ?? []).map((g) => ({ url: g.url, path: null })),
    status: 'draft',
    is_featured: false,
  })
}
