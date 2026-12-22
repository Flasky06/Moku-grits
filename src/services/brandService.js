import { mockStore } from '@/data/mockStore'
import { namedListService } from '@/services/namedListService'

// Brands: every product has exactly one. A brand still in use can't be deleted
// (ON DELETE RESTRICT in the schema).
const brands = namedListService({
  table: 'brands',
  setter: 'setBrands',
  inUse: (id) => (mockStore.products.some((p) => p.brand_id === id) ? 'Move its products to another brand first.' : null),
})

export const getBrands = brands.getAll
export const createBrand = brands.create
export const createBrands = brands.createMany
export const renameBrand = brands.rename
export const deleteBrand = brands.remove
