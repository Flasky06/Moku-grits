import { supabase } from '@/lib/supabase'
import { mockStore } from '@/data/mockStore'
import { byPosition, childrenOf } from '@/utils/categories'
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
    name: name.trim(),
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

/** @param {{ name: string, parent_id?: string|null }} input */
export async function updateCategory(id, { name, parent_id = null }) {
  const all = await getCategories()
  if (parent_id && childrenOf(all, id).length) {
    throw new Error('A group with subcategories can’t be moved inside another group.')
  }
  if (parent_id === id) throw new Error('A category can’t be its own group.')

  const values = { name: name.trim(), slug: uniqueSlug(name, await takenSlugs(id)), parent_id: parent_id || null }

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
