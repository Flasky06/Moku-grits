import { supabase } from '@/lib/supabase'
import { mockStore } from '@/data/mockStore'
import { byPosition, childrenOf } from '@/utils/categories'
import { tidyName } from '@/utils/names'
import { uniqueSlug } from '@/utils/slug'

const TABLE = 'categories'

// The header, menu, search, footer and shop all need the category list. They share one
// request: the first caller starts it and the others reuse the same promise. Any change
// to categories clears it so the next read is fresh.
let cachedCategories = null

export function clearCategoryCache() {
  cachedCategories = null
}

async function loadCategories() {
  if (!supabase) return [...mockStore.categories].sort(byPosition)

  const { data, error } = await supabase.from(TABLE).select('*').order('position').order('name')
  if (error) throw error
  return data
}

// Flat list (groups and subcategories) in display order. Use utils/categories to build the tree.
export function getCategories() {
  if (!cachedCategories) {
    cachedCategories = loadCategories().catch((error) => {
      clearCategoryCache() // let the next caller retry
      throw error
    })
  }
  return cachedCategories
}

// Ids of categories that have at least one product customers can see. Reads one product id
// per category, so it stays small however many products there are.
export async function getFilledCategoryIds() {
  if (!supabase) return [...new Set(mockStore.products.filter((p) => p.status === 'active').map((p) => p.category_id))]

  const { data, error } = await supabase
    .from(TABLE)
    .select('id, products!inner(id)')
    .eq('products.status', 'active')
    .limit(1, { referencedTable: 'products' })
  if (error) throw error
  return data.map((c) => c.id)
}

export async function getCategoryBySlug(slug) {
  if (!supabase) return mockStore.categories.find((c) => c.slug === slug) ?? null

  const { data, error } = await supabase.from(TABLE).select('*').eq('slug', slug).maybeSingle()
  if (error) throw error
  return data
}

async function takenSlugs(excludeId) {
  const all = await getCategories()
  return all.filter((c) => c.id !== excludeId).map((c) => c.slug)
}

// New categories go to the end of their group.
async function nextPosition(parentId) {
  const siblings = (await getCategories()).filter((c) => (c.parent_id ?? null) === (parentId ?? null))
  return siblings.reduce((max, c) => Math.max(max, c.position ?? 0), 0) + 1
}

/** @param {{ name: string, parent_id?: string|null }} input */
export async function createCategory({ name, parent_id = null }) {
  const values = {
    name: tidyName(name),
    slug: uniqueSlug(name, await takenSlugs()),
    parent_id: parent_id || null,
    position: await nextPosition(parent_id),
  }

  if (!supabase) {
    const category = { ...values, id: crypto.randomUUID(), created_at: new Date().toISOString() }
    mockStore.setCategories([...mockStore.categories, category])
    clearCategoryCache()
    return category
  }

  const { data, error } = await supabase.from(TABLE).insert(values).select().single()
  if (error) throw error
  clearCategoryCache()
  return data
}

/**
 * Adds many categories at once (Excel import). Rows are { name, group }: an empty group
 * makes a new main group; otherwise `group` names a main group in the shop or one added
 * by these rows. New groups are saved first, then the categories under them, each at the
 * end of its group. Returns { groups, categories } counts.
 */
export async function createCategories(rows) {
  const all = await getCategories()
  const key = (s) => s.trim().replace(/\s+/g, ' ').toLowerCase()
  const slugs = all.map((c) => c.slug)
  const slugFor = (name) => {
    const slug = uniqueSlug(name, slugs)
    slugs.push(slug)
    return slug
  }
  const nextPos = {}
  const positionIn = (parentId) => {
    const k = parentId ?? 'top'
    if (nextPos[k] == null) {
      nextPos[k] = all.filter((c) => (c.parent_id ?? null) === (parentId ?? null)).reduce((max, c) => Math.max(max, c.position ?? 0), 0)
    }
    nextPos[k] += 1
    return nextPos[k]
  }
  const insert = async (values) => {
    if (!values.length) return []
    if (!supabase) {
      const now = new Date().toISOString()
      const added = values.map((v) => ({ ...v, id: crypto.randomUUID(), created_at: now }))
      mockStore.setCategories([...mockStore.categories, ...added])
      return added
    }
    const { data, error } = await supabase.from(TABLE).insert(values).select()
    if (error) throw error
    return data
  }

  const groupId = new Map(all.filter((c) => !c.parent_id).map((g) => [key(g.name), g.id]))

  // 1. New main groups.
  const groupRows = rows.filter((r) => !key(r.group ?? '') && !groupId.has(key(r.name)))
  const addedGroups = await insert(groupRows.map((r) => ({ name: tidyName(r.name), slug: slugFor(r.name), parent_id: null, position: positionIn(null) })))
  for (const g of addedGroups) groupId.set(key(g.name), g.id)

  // 2. Categories under groups.
  const childRows = rows.filter((r) => key(r.group ?? ''))
  const missing = childRows.find((r) => !groupId.has(key(r.group)))
  if (missing) {
    clearCategoryCache()
    throw new Error(`No group called “${missing.group}”, so its categories weren’t added.${addedGroups.length ? ` ${addedGroups.length} new group(s) were added.` : ''}`)
  }
  let addedChildren = []
  try {
    addedChildren = await insert(
      childRows.map((r) => {
        const parent = groupId.get(key(r.group))
        return { name: tidyName(r.name), slug: slugFor(r.name), parent_id: parent, position: positionIn(parent) }
      }),
    )
  } catch (error) {
    clearCategoryCache()
    if (addedGroups.length) throw new Error(`The ${addedGroups.length} new group(s) were added, but their categories couldn’t be saved: ${error.message}`)
    throw error
  }
  clearCategoryCache()
  return { groups: addedGroups.length, categories: addedChildren.length }
}

/** @param {{ name: string, parent_id?: string|null }} input */
export async function updateCategory(id, { name, parent_id = null }) {
  const all = await getCategories()
  if (parent_id && childrenOf(all, id).length) {
    throw new Error('A group with subcategories can’t be moved inside another group.')
  }
  if (parent_id === id) throw new Error('A category can’t be its own group.')

  const values = { name: tidyName(name), slug: uniqueSlug(name, await takenSlugs(id)), parent_id: parent_id || null }

  if (!supabase) {
    mockStore.setCategories(mockStore.categories.map((c) => (c.id === id ? { ...c, ...values } : c)))
    clearCategoryCache()
    return { id, ...values }
  }

  const { data, error } = await supabase.from(TABLE).update(values).eq('id', id).select().single()
  if (error) throw error
  clearCategoryCache()
  return data
}

// Products in the category become uncategorised (ON DELETE SET NULL in the schema).
// Groups must be emptied of subcategories first (ON DELETE RESTRICT).
export async function deleteCategory(id) {
  if (childrenOf(await getCategories(), id).length) {
    throw new Error('Delete or move its subcategories first.')
  }

  if (!supabase) {
    mockStore.setCategories(mockStore.categories.filter((c) => c.id !== id))
    mockStore.setProducts(mockStore.products.map((p) => (p.category_id === id ? { ...p, category_id: null } : p)))
    clearCategoryCache()
    return
  }

  const { error } = await supabase.from(TABLE).delete().eq('id', id)
  if (error) throw error
  clearCategoryCache()
}
