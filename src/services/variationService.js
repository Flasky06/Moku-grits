import { mockStore } from '@/data/mockStore'
import { namedListService } from '@/services/namedListService'

// Variation names: what a product's options are, e.g. Storage or Length. The options and
// their prices are kept on each product. A name still in use can't be deleted.
const IN_USE = 'It’s used by some products. Pick another variation on them first.'

const variations = namedListService({
  table: 'variations',
  setter: 'setVariations',
  inUseMessage: IN_USE,
  inUse: (id) => (mockStore.products.some((p) => p.variation_id === id) ? IN_USE : null),
})

export const getVariations = variations.getAll
export const createVariation = variations.create
export const renameVariation = variations.rename
export const deleteVariation = variations.remove
