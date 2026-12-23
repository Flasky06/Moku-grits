import { useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Banknote, Check, ChevronRight, Home, Package, PackageX, ShieldCheck, Truck } from 'lucide-react'
import PriceTag from '@/components/product/PriceTag'
import ProductActions from '@/components/product/ProductActions'
import ProductGrid from '@/components/product/ProductGrid'
import ProductImage from '@/components/product/ProductImage'
import ProductVideo from '@/components/product/ProductVideo'
import StockStatus from '@/components/product/StockStatus'
import Container from '@/components/ui/Container'
import WhatsAppIcon from '@/components/ui/WhatsAppIcon'
import EmptyState from '@/components/ui/EmptyState'
import FormattedText from '@/components/product/FormattedText'
import { storeInfo } from '@/config/store'
import Seo from '@/components/seo/Seo'
import { useCategories, useProduct, useProducts } from '@/hooks/useCatalogue'
import { productDescription, productJsonLd } from '@/seo/meta'
import { formatPrice } from '@/utils/format'
import { ACCENT, accentAt } from '@/utils/accents'
import { discountPercent } from '@/utils/catalogue'
import { categoryPath } from '@/utils/categories'
import { isInStock } from '@/utils/inventory'
import { mainOption, optionsOf, withOption } from '@/utils/options'
import { enquiryLink, orderLink } from '@/utils/whatsapp'

const deliveryIcons = { Truck, Banknote }

// Keyed by slug so local state (colour) resets when moving between products.
export default function ProductDetailRoute() {
  const { slug } = useParams()
  return <ProductDetailPage key={slug} slug={slug} />
}

function ProductDetailPage({ slug }) {
  const { product: saved, loading } = useProduct(slug)
  const [optionName, setOptionName] = useState(null)
  const options = saved ? optionsOf(saved) : []
  const option = options.find((o) => o.name === optionName) ?? mainOption(options)
  // From here on `product` has the picked option's price and stock.
  const product = saved && withOption(saved, option)
  const { categories } = useCategories()
  const { products: related } = useProducts({ categoryIds: product?.category_id ? [product.category_id] : [], enabled: Boolean(product) })
  const [color, setColor] = useState(null)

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
        <Seo title="Product not found" noindex />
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
  const colors = product.colors ?? []
  const chosenColor = color ?? colors[0] ?? ''
  const photos = photosForColour(product, chosenColor)
  const specRows = [product.material && { label: 'Material', value: product.material }, ...(product.specs ?? [])].filter(Boolean)
  const inTheBox = product.in_the_box ?? []
  const warrantyRows = [
    product.warranty_type && { label: 'Type', value: product.warranty_type },
    product.warranty_period && { label: 'Duration', value: product.warranty_period },
  ].filter(Boolean)
  const warrantySummary = [product.warranty_period, product.warranty_type].filter(Boolean).join(' · ')
  const hasDetails = specRows.length > 0 || inTheBox.length > 0 || warrantyRows.length > 0
  const keyFeatures = product.key_features ?? []
  const choice = option && { label: product.variation || 'Option', name: option.name }
  const primaryLink = inStock ? orderLink(product, chosenColor, choice) : enquiryLink(product, choice)
  const primaryLabel = inStock ? 'WhatsApp' : 'Ask when it’s back'

  return (
    <>
      <Seo
        title={product.name}
        description={productDescription(saved)}
        image={product.image_url || undefined}
        path={`/products/${product.slug}`}
        type="product"
        jsonLd={productJsonLd(saved)}
      />
      <Container className="pt-6 pb-28 sm:pt-8 md:pb-12">
        {/* Shop and each category link get one of the logo colours. */}
        <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1.5 text-sm text-ink-subtle">
          <Link
            to="/"
            className={`-my-2 inline-flex shrink-0 items-center gap-1 py-2 font-medium hover:underline ${ACCENT.teal.text}`}
          >
            <Home className="size-3.5" aria-hidden="true" /> Shop
          </Link>
          {categoryPath(categories, product.category_id).map((c, i, path) => {
            const accent = accentAt(i + 1)
            return (
              <span key={c.id} className={`flex shrink-0 items-center gap-1.5 ${i < path.length - 1 ? 'hidden sm:flex' : ''}`}>
                <ChevronRight className="size-3.5 shrink-0" aria-hidden="true" />
                <Link
                  to={`/?category=${c.slug}`}
                  className={`-my-2 max-w-[45vw] truncate py-2 font-medium hover:underline sm:max-w-56 ${accent.text}`}
                >
                  {c.name}
                </Link>
              </span>
            )
          })}
          <ChevronRight className="size-3.5 shrink-0" aria-hidden="true" />
          <span aria-current="page" className="truncate text-ink">
            {product.name}
          </span>
        </nav>

        <div className="mt-5 grid gap-8 md:grid-cols-[18.75rem_minmax(0,1fr)] lg:grid-cols-[25rem_minmax(0,1fr)] lg:gap-12 xl:grid-cols-[30rem_minmax(0,1fr)] xl:gap-16 2xl:grid-cols-[36rem_minmax(0,1fr)] 2xl:gap-20">
          <div className="relative mx-auto w-full max-w-sm min-w-0 self-start md:sticky md:top-34 md:max-w-none">
            {/* Keyed by colour so a new colour starts on its first photo. */}
            <Gallery key={chosenColor} photos={photos} name={product.name} />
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
            <h1 className="mt-1.5 text-2xl leading-tight font-bold tracking-tight sm:text-3xl 2xl:text-4xl">{product.name}</h1>

            <div className="mt-4">
              <PriceTag product={product} size="lg" />
              {discount > 0 && (
                <p className="mt-1.5 text-sm text-ink-muted">You save {formatPrice(product.compare_at_price - product.price)}</p>
              )}
            </div>

            <StockStatus product={product} className="mt-4" />
            {keyFeatures.length > 0 && (
              <section aria-labelledby="key-features" className="mt-6">
                <h2 id="key-features" className="text-sm font-semibold text-ink">
                  Key features
                </h2>
                <ul className="mt-2.5 space-y-1.5 text-sm text-ink-muted">
                  {keyFeatures.map((feature) => (
                    <li key={feature} className="flex gap-2">
                      <Check className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden="true" />
                      <span>{featureText(feature)}</span>
                    </li>
                  ))}
                </ul>
              </section>
            )}
            <ProductVideo url={product.video_url} title={product.name} className="mt-4" />

            <div className="mt-7 max-w-lg space-y-4 xl:max-w-xl 2xl:max-w-2xl rounded-2xl border border-border bg-white p-4 sm:p-5">
              {option && (
                <fieldset>
                  <legend className="text-sm font-medium">
                    {choice.label}: <span className="text-ink-muted">{option.name}</span>
                  </legend>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {options.map((o) => {
                      const picked = o.name === option.name
                      return (
                        <button
                          key={o.name}
                          type="button"
                          onClick={() => setOptionName(o.name)}
                          aria-pressed={picked}
                          className={`min-h-11 rounded-lg border px-3.5 py-1.5 text-left text-sm font-medium transition ${
                            picked ? 'border-brand bg-brand-soft text-brand' : 'border-border-strong hover:border-ink-subtle'
                          }`}
                        >
                          {o.name}
                          <span className={`block text-xs font-normal ${picked ? '' : 'text-ink-muted'}`}>
                            {o.is_available ? formatPrice(o.price) : 'Out of stock'}
                          </span>
                        </button>
                      )
                    })}
                  </div>
                </fieldset>
              )}
              {colors.length === 1 && (
                <p className="text-sm font-medium">
                  Colour: <span className="text-ink-muted">{colors[0]}</span>
                </p>
              )}
              {colors.length > 1 && (
                <fieldset>
                  <legend className="text-sm font-medium">
                    Colour: <span className="text-ink-muted">{chosenColor}</span>
                  </legend>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {colors.map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setColor(c)}
                        aria-pressed={c === chosenColor}
                        className={`h-9 rounded-lg border px-3.5 text-sm font-medium transition ${
                          c === chosenColor ? 'border-brand bg-brand-soft text-brand' : 'border-border-strong hover:border-ink-subtle'
                        }`}
                      >
                        {c}
                      </button>
                    ))}
                  </div>
                </fieldset>
              )}
              <a
                href={primaryLink}
                target="_blank"
                rel="noreferrer"
                className="hidden h-12 w-full items-center justify-center gap-2 rounded-xl bg-brand font-semibold text-white transition hover:bg-brand-hover md:flex"
              >
                <WhatsAppIcon className="size-6" /> {primaryLabel}
              </a>
              {inStock && <p className="text-xs text-ink-subtle">Order or ask a question — your message is written for you.</p>}

              <ul className="space-y-2.5 border-t border-border pt-4 text-sm text-ink-muted">
                {storeInfo.delivery.map(({ icon, text }) => {
                  const Icon = deliveryIcons[icon] ?? Truck
                  return (
                    <li key={text} className="flex items-center gap-2.5">
                      <Icon className="size-4 shrink-0 text-brand" aria-hidden="true" />
                      {text}
                    </li>
                  )
                })}
                {warrantySummary && (
                  <li className="flex items-center gap-2.5">
                    <ShieldCheck className="size-4 shrink-0 text-brand" aria-hidden="true" />
                    {warrantySummary}
                  </li>
                )}
              </ul>
            </div>
          </div>
        </div>

        {(product.description || hasDetails) && (
          <div
            className={`mt-12 grid gap-10 border-t border-border pt-10 lg:gap-14 ${
              product.description && hasDetails ? 'lg:grid-cols-2' : ''
            }`}
          >
            {product.description && (
              <section>
                <h2 className="text-xl font-bold tracking-tight">About this product</h2>
                <Description text={product.description} />
              </section>
            )}
            {hasDetails && (
              <div className="space-y-10">
                {specRows.length > 0 && (
                  <section>
                    <h2 className="text-xl font-bold tracking-tight">Specifications</h2>
                    <InfoTable rows={specRows} />
                  </section>
                )}
                {inTheBox.length > 0 && (
                  <section>
                    <h2 className="text-xl font-bold tracking-tight">What’s in the box</h2>
                    <ul className="mt-4 grid gap-2 text-sm sm:grid-cols-2">
                      {inTheBox.map((item) => (
                        <li key={item} className="flex items-center gap-2.5 rounded-xl border border-border px-3.5 py-2.5">
                          <Package className="size-4 shrink-0 text-brand" aria-hidden="true" />
                          {capitalise(item)}
                        </li>
                      ))}
                    </ul>
                  </section>
                )}
                {warrantyRows.length > 0 && (
                  <section>
                    <h2 className="text-xl font-bold tracking-tight">Warranty</h2>
                    <InfoTable rows={warrantyRows} />
                  </section>
                )}
              </div>
            )}
          </div>
        )}

        {moreLikeThis.length > 0 && (
          <section className="mt-16">
            <div className="mb-5 flex flex-wrap items-baseline gap-x-4 gap-y-1">
              <h2 className="text-xl font-bold tracking-tight">More in {category?.name ?? 'this category'}</h2>
              {category && (
                <Link to={`/?category=${category.slug}`} className="-my-2 inline-flex items-center gap-0.5 py-2 text-sm font-semibold text-brand hover:underline">
                  View all <ChevronRight className="size-4" aria-hidden="true" />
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
            <p className="truncate text-xs text-ink-muted">{option ? `${option.name} · ${product.name}` : product.name}</p>
            <p className="font-bold tabular-nums">{formatPrice(product.price)}</p>
          </div>
          <a
            href={primaryLink}
            target="_blank"
            rel="noreferrer"
            className="flex h-12 items-center gap-2 rounded-xl bg-brand px-5 text-sm font-semibold text-white"
          >
            <WhatsAppIcon className="size-6" /> {inStock ? 'WhatsApp' : 'Ask'}
          </a>
        </div>
      </div>
    </>
  )
}

// "Battery: Up to 18 hours" or "Tilt Function – Adjust the angle" → bold label, normal text.
// Only a colon or a dash with spaces around it counts, so "40–80 Inch" stays intact.
// Lines without one (or with a label over 40 characters) stay plain.
function featureText(feature) {
  const match = feature.match(/:|\s[–—-]\s/)
  if (!match || match.index <= 0 || match.index > 40) return feature
  const isColon = match[0] === ':'
  const labelEnd = isColon ? match.index + 1 : match.index
  return (
    <>
      <strong className="font-semibold text-ink">{feature.slice(0, labelEnd)}</strong>
      {feature.slice(labelEnd)}
    </>
  )
}

// Main photo plus extra photos: swipe on phones, tap thumbnails anywhere.
// "charging cable" → "Charging cable"; leaves "USB-C cable" or "iPhone case" alone.
function capitalise(text) {
  return /^[a-z][a-z]/.test(text) ? text[0].toUpperCase() + text.slice(1) : text
}

const LONG_DESCRIPTION = 700 // characters before "Read more" appears

// Product description; very long ones start folded with a "Read more" button.
function Description({ text }) {
  const long = text.length > LONG_DESCRIPTION
  const [open, setOpen] = useState(false)
  const folded = long && !open
  return (
    <div className="mt-4">
      <div className={folded ? 'relative max-h-72 overflow-hidden' : undefined}>
        <FormattedText text={text} lead />
        {folded && <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-white" aria-hidden="true" />}
      </div>
      {long && (
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-brand hover:underline"
        >
          {open ? 'Show less' : 'Read more'}
          <ChevronRight className={`size-4 transition ${open ? '-rotate-90' : 'rotate-90'}`} aria-hidden="true" />
        </button>
      )}
    </div>
  )
}

// Photos for the chosen colour: that colour's photos first, then "any colour" ones.
// Photos tagged with another of the product's colours are hidden. If no photo is
// tagged with the chosen colour, every photo shows, as before.
function photosForColour(product, colourName) {
  const colourIds = product.color_ids ?? []
  const chosenId = colourIds[(product.colors ?? []).indexOf(colourName)]
  const all = [
    { url: product.image_url, colorId: product.image_color_id },
    ...(product.gallery ?? []).map((g) => ({ url: g.url, colorId: g.color_id })),
  ].filter((p) => p.url)
  // A tag for a colour the product no longer has counts as "any colour".
  const tagOf = (p) => (colourIds.includes(p.colorId) ? p.colorId : null)
  const own = all.filter((p) => chosenId && tagOf(p) === chosenId)
  if (!own.length) return all.map((p) => p.url)
  return [...own, ...all.filter((p) => !tagOf(p))].map((p) => p.url)
}

function Gallery({ photos, name }) {
  const trackRef = useRef(null)
  const [active, setActive] = useState(0)

  if (photos.length <= 1) {
    return <ProductImage src={photos[0]} alt={name} loading="eager" className="aspect-square rounded-2xl border border-border bg-surface-muted" />
  }

  function show(i) {
    const track = trackRef.current
    track?.scrollTo({ left: track.clientWidth * i, behavior: 'smooth' })
  }

  return (
    <div>
      <div
        ref={trackRef}
        onScroll={(e) => setActive(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}
        className="flex snap-x snap-mandatory overflow-x-auto rounded-2xl border border-border bg-surface-muted [scrollbar-width:none]"
      >
        {photos.map((src, i) => (
          <ProductImage
            key={src}
            src={src}
            alt={`${name}, photo ${i + 1} of ${photos.length}`}
            loading={i === 0 ? 'eager' : 'lazy'}
            className="aspect-square w-full shrink-0 snap-center"
          />
        ))}
      </div>
      <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
        {photos.map((src, i) => (
          <button
            key={src}
            type="button"
            onClick={() => show(i)}
            aria-label={`Show photo ${i + 1}`}
            aria-current={i === active}
            className={`size-16 shrink-0 overflow-hidden rounded-lg border-2 transition sm:size-18 ${
              i === active ? 'border-brand' : 'border-transparent opacity-70 hover:opacity-100'
            }`}
          >
            <ProductImage src={src} alt="" loading="eager" className="size-full" />
          </button>
        ))}
      </div>
    </div>
  )
}

// Label / value rows (specifications, warranty).
function InfoTable({ rows }) {
  return (
    <dl className="mt-4 overflow-hidden rounded-2xl border border-border text-sm">
      {rows.map((r) => (
        <div key={r.label} className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-4 px-4 py-3 odd:bg-surface-muted">
          <dt className="font-medium text-ink-muted">{r.label}</dt>
          <dd className="text-ink">{r.value}</dd>
        </div>
      ))}
    </dl>
  )
}
