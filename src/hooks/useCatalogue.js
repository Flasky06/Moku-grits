import { useAsync } from '@/hooks/useAsync'
import { getBrands } from '@/services/brandService'
import { getCategories } from '@/services/categoryService'
import { getColors } from '@/services/colorService'
import { getAllProducts, getProductById, getProductBySlug, getProducts, hasOffers } from '@/services/productService'

export function useCategories() {
  const { data, ...rest } = useAsync(getCategories, [])
  return { categories: data ?? [], ...rest }
}

export function useBrands() {
  const { data, ...rest } = useAsync(getBrands, [])
  return { brands: data ?? [], ...rest }
}

export function useColors() {
  const { data, ...rest } = useAsync(getColors, [])
  return { colors: data ?? [], ...rest }
}

// `enabled: false` skips the request (e.g. suggestions while the box is closed).
export function useProducts({ categoryIds = [], search, sort, featured, enabled = true } = {}) {
  const { data, ...rest } = useAsync(
    () => (enabled ? getProducts({ categoryIds, search, sort, featured }) : Promise.resolve([])),
    [categoryIds.join(','), search, sort, featured, enabled],
  )
  return { products: data ?? [], ...rest }
}

export function useHasOffers() {
  const { data } = useAsync(hasOffers, [])
  return Boolean(data)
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
