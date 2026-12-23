// Availability is a simple yes/no: most stock is sourced on demand rather than
// held by the shop, so there are no quantities to track.
// A product with options is out of stock once all of them are.
export const isInStock = (p) => Boolean(p.is_available) && (!p.options?.length || p.options.some((o) => o.is_available))
export const isOutOfStock = (p) => !isInStock(p)

export function summarizeInventory(products) {
  return {
    total: products.length,
    active: products.filter((p) => p.status === 'active').length,
    drafts: products.filter((p) => p.status !== 'active').length,
    outOfStock: products.filter(isOutOfStock).length,
  }
}
