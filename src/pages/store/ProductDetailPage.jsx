import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ChevronRight, MessageCircle, PackageX, Send, ShoppingBag, Smartphone } from 'lucide-react'
import PriceTag from '@/components/product/PriceTag'
import ProductActions from '@/components/product/ProductActions'
import ProductGrid from '@/components/product/ProductGrid'
import ProductImage from '@/components/product/ProductImage'
import ProductVideo from '@/components/product/ProductVideo'
import StockStatus from '@/components/product/StockStatus'
import QuantityStepper from '@/components/product/QuantityStepper'
import Container from '@/components/ui/Container'
import EmptyState from '@/components/ui/EmptyState'
import { useCategories, useProduct, useProducts } from '@/hooks/useCatalogue'
import { formatPrice } from '@/utils/format'
import { discountPercent } from '@/utils/catalogue'
import { categoryPath } from '@/utils/categories'
import { isInStock } from '@/utils/inventory'
import { enquiryLink, orderLink } from '@/utils/whatsapp'

const steps = [
  { icon: ShoppingBag, text: 'Choose the quantity you want' },
  { icon: Send, text: 'Tap “Order on WhatsApp” — your order is written for you' },
  { icon: Smartphone, text: 'Send the message and we’ll confirm your order' },
]

// Keyed by slug so local state (quantity) resets when moving between products.
export default function ProductDetailRoute() {
  const { slug } = useParams()
  return <ProductDetailPage key={slug} slug={slug} />
}

function ProductDetailPage({ slug }) {
  const { product, loading } = useProduct(slug)
  const { categories } = useCategories()
  const { products: related } = useProducts({ categoryIds: product?.category_id ? [product.category_id] : [], enabled: Boolean(product) })
  const [quantity, setQuantity] = useState(1)

  if (loading) {
    return (
      <Container className="grid animate-pulse gap-8 py-8 md:grid-cols-2">
        <div className="aspect-square rounded-2xl bg-surface-raised" />
        <div className="space-y-4">
          <div className="h-8 w-2/3 rounded bg-surface-raised" />
          <div className="h-6 w-1/4 rounded bg-surface-raised" />
        </div>
      </Container>
    )
  }

  if (!product) {
    return (
      <Container className="py-16">
        <EmptyState
          icon={PackageX}
          title="Product not found"
          description="It may have been removed or the link is incorrect."
          action={
            <Link to="/" className="rounded-lg bg-brand px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-hover">
              Browse products
            </Link>
          }
        />
      </Container>
    )
  }

  const category = categories.find((c) => c.id === product.category_id)
  const categoryNames = Object.fromEntries(categories.map((c) => [c.id, c.name]))
  const inStock = isInStock(product)
  const discount = discountPercent(product)
  const moreLikeThis = related.filter((p) => p.id !== product.id).slice(0, 5)
  const primaryLink = inStock ? orderLink(product, quantity) : enquiryLink(product)
  const primaryLabel = inStock ? 'Order on WhatsApp' : 'Ask when it’s back'

  return (
    <>
      <Container className="pt-6 pb-28 sm:pt-8 md:pb-12">
        <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1.5 text-sm text-ink-subtle">
          <Link to="/" className="shrink-0 hover:text-ink">
            Shop
          </Link>
          {categoryPath(categories, product.category_id).map((c, i, path) => (
            <span key={c.id} className={`flex min-w-0 items-center gap-1.5 ${i < path.length - 1 ? 'hidden sm:flex' : ''}`}>
              <ChevronRight className="size-3.5 shrink-0" />
              <Link to={`/?category=${c.slug}`} className="truncate hover:text-ink">
                {c.name}
              </Link>
            </span>
          ))}
          <ChevronRight className="size-3.5 shrink-0" />
          <span className="truncate text-ink">{product.name}</span>
        </nav>

        <div className="mt-5 grid gap-8 md:grid-cols-2 lg:gap-14">
          <div className="relative self-start md:sticky md:top-44">
            <ProductImage src={product.image_url} alt={product.name} loading="eager" className="aspect-square rounded-2xl border border-border bg-surface-muted" />
            {discount > 0 && (
              <span className="absolute top-3 left-3 rounded-md bg-sale px-2.5 py-1 text-xs font-bold text-white">-{discount}%</span>
            )}
            <ProductActions product={product} className="absolute top-3 right-3" />
          </div>

          <div>
            {(product.brand || category) && (
              <p className="text-xs font-semibold tracking-wider text-ink-subtle uppercase">
                {[product.brand, category?.name].filter(Boolean).join(' · ')}
              </p>
            )}
            <h1 className="mt-1.5 text-2xl leading-tight font-bold tracking-tight sm:text-3xl">{product.name}</h1>

            <div className="mt-4">
              <PriceTag product={product} size="lg" />
              {discount > 0 && (
                <p className="mt-1 text-sm font-medium text-sale">You save {formatPrice(product.compare_at_price - product.price)}</p>
              )}
            </div>

            <StockStatus product={product} className="mt-4" />
            <ProductVideo url={product.video_url} title={product.name} className="mt-4" />

            {product.description && <p className="mt-5 leading-relaxed text-ink-muted">{product.description}</p>}

            <div className="mt-7 space-y-3 rounded-2xl border border-border p-4 sm:p-5">
              {inStock && (
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">Quantity</span>
                  <QuantityStepper value={quantity} onChange={setQuantity} />
                </div>
              )}
              {inStock && quantity > 1 && (
                <p className="flex justify-between text-sm text-ink-muted">
                  Total <span className="font-semibold text-ink tabular-nums">{formatPrice(product.price * quantity)}</span>
                </p>
              )}
              <a
                href={primaryLink}
                target="_blank"
                rel="noreferrer"
                className="hidden h-12 w-full items-center justify-center gap-2 rounded-xl bg-brand font-semibold text-white transition hover:bg-brand-hover md:flex"
              >
                <MessageCircle className="size-5" /> {primaryLabel}
              </a>
              {inStock && (
                <a
                  href={enquiryLink(product)}
                  target="_blank"
                  rel="noreferrer"
                  className="flex h-12 w-full items-center justify-center rounded-xl border border-border-strong font-semibold hover:bg-surface-muted"
                >
                  Ask a question
                </a>
              )}
            </div>

            <div className="mt-6 rounded-2xl bg-surface-muted p-4 sm:p-5">
              <h2 className="text-sm font-semibold">How ordering works</h2>
              <ol className="mt-3 space-y-3">
                {steps.map(({ icon: Icon, text }, i) => (
                  <li key={text} className="flex items-center gap-3 text-sm text-ink-muted">
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-surface text-brand shadow-card">
                      <Icon className="size-4" aria-hidden="true" />
                    </span>
                    <span>
                      <span className="sr-only">Step {i + 1}: </span>
                      {text}
                    </span>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </div>

        {moreLikeThis.length > 0 && (
          <section className="mt-16">
            <div className="mb-5 flex items-end justify-between">
              <h2 className="text-xl font-bold tracking-tight">More in {category?.name ?? 'this category'}</h2>
              {category && (
                <Link to={`/?category=${category.slug}`} className="text-sm font-semibold text-brand hover:underline">
                  View all
                </Link>
              )}
            </div>
            <ProductGrid products={moreLikeThis} categoryNames={categoryNames} />
          </section>
        )}
      </Container>

      {/* Mobile: keep the main action in reach. */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-surface/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur md:hidden">
        <div className="flex items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs text-ink-muted">{product.name}</p>
            <p className="font-bold tabular-nums">{formatPrice(product.price * (inStock ? quantity : 1))}</p>
          </div>
          <a
            href={primaryLink}
            target="_blank"
            rel="noreferrer"
            className="flex h-12 items-center gap-2 rounded-xl bg-brand px-5 text-sm font-semibold text-white"
          >
            <MessageCircle className="size-5" /> {inStock ? 'Order' : 'Ask'}
          </a>
        </div>
      </div>
    </>
  )
}
