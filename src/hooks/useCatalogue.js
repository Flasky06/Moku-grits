import { useAsync } from '@/hooks/useAsync'
import { getBrands } from '@/services/brandService'
import { getCategories, getFilledCategoryIds } from '@/services/categoryService'
import { getColors } from '@/services/colorService'
import { getAllProducts, getProductById, getProductBySlug, getProducts } from '@/services/productService'
import { getVariations } from '@/services/variationService'

export function useCategories() {
  const { data, ...rest } = useAsync(getCategories, [])
  return { categories: data ?? [], ...rest }
}

// Categories with products in them: null while loading, and if the check fails.
export function useFilledCategoryIds() {
  const { data, loading } = useAsync(getFilledCategoryIds, [])
  return { filledIds: data, loading }
}

export function useBrands() {
  const { data, ...rest } = useAsync(getBrands, [])
  return { brands: data ?? [], ...rest }
}

export function useColors() {
  const { data, ...rest } = useAsync(getColors, [])
  return { colors: data ?? [], ...rest }
}

export function useVariations() {
  const { data, ...rest } = useAsync(getVariations, [])
  return { variations: data ?? [], ...rest }
}

// `enabled: false` skips the request (e.g. suggestions while the box is closed).
export function useProducts({ categoryIds = [], search, sort, featured, enabled = true } = {}) {
  const { data, ...rest } = useAsync(
    () => (enabled ? getProducts({ categoryIds, search, sort, featured }) : Promise.resolve([])),
    [categoryIds.join(','), search, sort, featured, enabled],
  )
  return { products: data ?? [], ...rest }
}

export function useProduct(slug) {
  const { data, ...rest } = useAsync(() => getProductBySlug(slug), [slug])
  return { product: data, ...rest }
}

/* Admin */

export function useAllProducts() {
  const { data, ...rest } = useAsync(getAllProducts, [])
  return { products: data ?? [], ...rest }
}

export function useProductById(id) {
  const { data, ...rest } = useAsync(() => (id ? getProductById(id) : Promise.resolve(null)), [id])
  return { product: data, ...rest }
}
