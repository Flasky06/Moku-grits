import { Palette } from 'lucide-react'
import NamedListManager from '@/components/admin/NamedListManager'
import { useAllProducts, useColors } from '@/hooks/useCatalogue'
import { createColor, createColors, deleteColor, renameColor } from '@/services/colorService'

export default function AdminColorsPage() {
  const { colors, loading, reload } = useColors()
  const { products } = useAllProducts()

  const counts = {}
  for (const p of products) for (const id of p.color_ids ?? []) counts[id] = (counts[id] ?? 0) + 1

  return (
    <NamedListManager
      title="Colours"
      description="The colours staff can tick on a product; customers pick one when ordering"
      noun="Colour"
      icon={Palette}
      emptyHint="Add colours like Black, White or Blue, then tick them on each product."
      items={colors}
      loading={loading}
      reload={reload}
      counts={counts}
      deleteMessage={(c, count) =>
        count ? `“${c.name}” will be removed from ${count} product(s). The products themselves are kept.` : `“${c.name}” will be deleted.`
      }
      create={createColor}
      rename={renameColor}
      remove={deleteColor}
      importKind="colors"
      createMany={createColors}
    />
  )
}
