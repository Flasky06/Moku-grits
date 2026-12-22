import { Tag } from 'lucide-react'
import NamedListManager from '@/components/admin/NamedListManager'
import { useAllProducts, useBrands } from '@/hooks/useCatalogue'
import { createBrand, createBrands, deleteBrand, renameBrand } from '@/services/brandService'

export default function AdminBrandsPage() {
  const { brands, loading, reload } = useBrands()
  const { products } = useAllProducts()

  const counts = {}
  for (const p of products) counts[p.brand_id] = (counts[p.brand_id] ?? 0) + 1

  return (
    <NamedListManager
      title="Brands"
      description="The brands staff can choose from when adding a product"
      noun="Brand"
      icon={Tag}
      emptyHint="Add the brands you sell, then pick one on each product."
      items={brands}
      loading={loading}
      reload={reload}
      counts={counts}
      blockInUse
      deleteMessage={(b) => `“${b.name}” will be removed from the list.`}
      create={createBrand}
      rename={renameBrand}
      remove={deleteBrand}
      importKind="brands"
      createMany={createBrands}
    />
  )
}
