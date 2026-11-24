import { Link } from 'react-router-dom'
import { Play } from 'lucide-react'
import PriceTag from '@/components/product/PriceTag'
import ProductImage from '@/components/product/ProductImage'
import { discountPercent } from '@/utils/catalogue'
import { isInStock } from '@/utils/inventory'

export default function ProductCard({ product, categoryName }) {
  const discount = discountPercent(product)
  const soldOut = !isInStock(product)

  return (
    <article className="group relative flex flex-col rounded-2xl border border-border bg-surface p-2.5 transition-colors hover:border-gold focus-within:border-gold sm:p-3">
      <div className="relative overflow-hidden rounded-xl">
        <ProductImage
          src={product.image_url}
          alt={product.name}
          className={`aspect-square bg-surface-muted [&_img]:transition [&_img]:duration-500 group-hover:[&_img]:scale-105 ${soldOut ? 'opacity-60' : ''}`}
        />
        <div className="absolute top-2 left-2 flex flex-col items-start gap-1">
          {discount > 0 && <span className="rounded-md bg-sale px-2 py-0.5 text-[11px] font-bold text-white">-{discount}%</span>}
          {soldOut && <span className="rounded-md bg-ink px-2 py-0.5 text-[11px] font-semibold text-white">Out of stock</span>}
        </div>
        {product.video_url && (
          <span className="absolute bottom-2 left-2 flex items-center gap-1 rounded-md bg-black/70 px-1.5 py-0.5 text-[10px] font-semibold text-white backdrop-blur">
            <Play className="size-2.5 fill-current" aria-hidden="true" /> Video
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col px-0.5 pt-3">
        {/* Every product has a brand; the category is only a fallback for older data. */}
        <p className="truncate text-[10px] tracking-wider text-ink-subtle uppercase">{product.brand || categoryName}</p>
        <h3 className="mt-0.5 line-clamp-2 text-sm leading-snug font-medium">
          {/* Stretched link: the whole card is clickable, the save button stays separate. */}
          <Link to={`/products/${product.slug}`} className="after:absolute after:inset-0 after:rounded-2xl hover:text-brand">
            {product.name}
          </Link>
        </h3>
        <div className="mt-auto pt-2">
          <PriceTag product={product} />
        </div>
      </div>
    </article>
  )
}
