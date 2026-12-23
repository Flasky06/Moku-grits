import ProductCard from '@/components/product/ProductCard'

const columns = {
  // Used for short rows (e.g. 5 related products on the product page).
  default: 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5',
  // Shop grid: column counts divide the page sizes (12/24/48) so rows end evenly.
  sidebar: 'grid-cols-2 sm:grid-cols-3 min-[75rem]:grid-cols-4 2xl:grid-cols-6',
}

const gridClass = (layout) => `grid gap-3 sm:gap-4 ${columns[layout]}`

export function ProductGridSkeleton({ count = 8, layout = 'default' }) {
  return (
    <div className={gridClass(layout)} aria-hidden="true">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="animate-pulse rounded-2xl border border-border p-3">
          <div className="aspect-square rounded-xl bg-surface-raised" />
          <div className="mt-3 h-3 w-1/3 rounded bg-surface-raised" />
          <div className="mt-2 h-4 w-4/5 rounded bg-surface-raised" />
          <div className="mt-3 h-4 w-1/2 rounded bg-surface-raised" />
        </div>
      ))}
    </div>
  )
}

// `categoryNames` maps category id -> name for the small label on each card.
export default function ProductGrid({ products, categoryNames = {}, layout = 'default' }) {
  return (
    <div className={gridClass(layout)}>
      {products.map((p) => (
        <ProductCard key={p.id} product={p} categoryName={categoryNames[p.category_id]} />
      ))}
    </div>
  )
}
