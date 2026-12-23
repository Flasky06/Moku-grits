import { Layers } from 'lucide-react'
import NamedListManager from '@/components/admin/NamedListManager'
import { useAllProducts, useVariations } from '@/hooks/useCatalogue'
import { createVariation, deleteVariation, renameVariation } from '@/services/variationService'

export default function AdminVariationsPage() {
  const { variations, loading, reload } = useVariations()
  const { products } = useAllProducts()

  const counts = {}
  for (const p of products) if (p.variation_id) counts[p.variation_id] = (counts[p.variation_id] ?? 0) + 1

  return (
    <NamedListManager
      title="Variations"
      description="Names only, such as Storage or Length. Add the choices and prices, like 128GB and 256GB, on each product"
      noun="Variation"
      icon={Layers}
      emptyHint="Add names like Storage, Capacity or Length, then pick one on a product."
      items={variations}
      loading={loading}
      reload={reload}
      counts={counts}
      blockInUse
      deleteMessage={(v) => `“${v.name}” will be removed from the list.`}
      create={createVariation}
      rename={renameVariation}
      remove={deleteVariation}
    />
  )
}
