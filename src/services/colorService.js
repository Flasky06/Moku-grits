import { mockStore } from '@/data/mockStore'
import { namedListService } from '@/services/namedListService'

// Colours: a product can have none, one or several. Deleting a colour just removes
// it from those products (ON DELETE CASCADE on product_colors).
const colors = namedListService({
  table: 'colors',
  setter: 'setColors',
  onDelete: (id) =>
    mockStore.setProducts(mockStore.products.map((p) => ({ ...p, color_ids: (p.color_ids ?? []).filter((c) => c !== id) }))),
})

export const getColors = colors.getAll
export const createColor = colors.create
export const createColors = colors.createMany
export const renameColor = colors.rename
export const deleteColor = colors.remove
