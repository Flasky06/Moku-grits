// Two-level category helpers. A category with no parent_id is a group
// (e.g. "Mobile Accessories"); its children are subcategories (e.g. "Power Banks").

export const byPosition = (a, b) => (a.position ?? 0) - (b.position ?? 0) || a.name.localeCompare(b.name)

export const topLevel = (categories) => categories.filter((c) => !c.parent_id).sort(byPosition)

export const childrenOf = (categories, parentId) => categories.filter((c) => c.parent_id === parentId).sort(byPosition)

// [{ ...group, children: [...] }] in display order.
export function buildCategoryTree(categories) {
  return topLevel(categories).map((group) => ({ ...group, children: childrenOf(categories, group.id) }))
}

// The category itself plus its subcategories, for "show everything in this group" filtering.
export function withDescendants(categories, id) {
  if (!id) return []
  return [id, ...childrenOf(categories, id).map((c) => c.id)]
}

export const findBySlug = (categories, slug) => categories.find((c) => c.slug === slug) ?? null

// What a product is ("Power Banks", "Microphones"): every subcategory, plus main categories
// that have none. In menu order.
export function productTypes(categories) {
  return buildCategoryTree(categories).flatMap((group) => (group.children.length ? group.children : [group]))
}

// [group] or [group, subcategory] — for breadcrumbs.
export function categoryPath(categories, id) {
  const category = categories.find((c) => c.id === id)
  if (!category) return []
  const parent = category.parent_id && categories.find((c) => c.id === category.parent_id)
  return parent ? [parent, category] : [category]
}

// Shown under a category box, because the box itself only shows the last name.
export function categoryHint(categories, id) {
  const path = categoryPath(categories, id)
  if (path.length === 2) return `${path[0].name} › ${path[1].name}`
  if (!path.length) return ''
  return childrenOf(categories, id).length ? 'Main category. Pick a subcategory if one fits.' : 'Main category'
}

// Flat list in tree order with a depth.
export function flattenTree(categories) {
  return buildCategoryTree(categories).flatMap((group) => [
    { ...group, depth: 0 },
    ...group.children.map((child) => ({ ...child, depth: 1 })),
  ])
}
