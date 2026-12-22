import { Link } from 'react-router-dom'
import Seo from '@/components/seo/Seo'
import Container from '@/components/ui/Container'
import WhatsAppIcon from '@/components/ui/WhatsAppIcon'
import { storeInfo } from '@/config/store'
import { useCategories, useProducts } from '@/hooks/useCatalogue'
import { topLevel } from '@/utils/categories'
import { accentAt } from '@/utils/accents'
import { INFO_PAGES } from '@/seo/meta'
import { generalEnquiryLink } from '@/utils/whatsapp'

const page = INFO_PAGES.about

// Only what the shop already promises elsewhere on the site. When the owner shares the
// shop's story (when it started, what it's known for), add it as a section here.
const REASONS = [
  { title: 'Order in one message', text: 'No account and no checkout. Tap “Order on WhatsApp” and we take it from there.' },
  { title: 'Free delivery in the CBD', text: 'Anywhere within Nairobi CBD. Outside it, ask us for the cost.' },
  { title: 'Cash on delivery', text: 'Pay when your order reaches you.' },
  { title: 'A shop you can visit', text: `See it before you buy at ${storeInfo.addressLines[0]}.` },
]

// Main categories that have products, so every link leads somewhere.
function useMainCategories() {
  const { categories } = useCategories()
  const { products } = useProducts()
  const used = new Set(products.map((p) => p.category_id))
  for (const c of categories) if (used.has(c.id) && c.parent_id) used.add(c.parent_id)
  return topLevel(categories).filter((c) => used.has(c.id))
}

export default function AboutPage() {
  const groups = useMainCategories()

  return (
    <Container className="py-10 lg:py-14">
      <Seo title={page.title} description={page.description} path={page.path} />

      <h1 className="font-display text-3xl font-bold tracking-tight text-ink">About {storeInfo.name}</h1>
      <p className="mt-3 max-w-2xl text-lg leading-relaxed text-ink-muted">
        We sell phones, tablets, gadgets and accessories from our shop at {storeInfo.addressLines.join(', ')}, in Nairobi CBD. Browse
        here, then order in one WhatsApp message.
      </p>

      <h2 className="mt-12 font-display text-xl font-semibold text-ink">Why shop with us</h2>
      <ul className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {REASONS.map((r, i) => (
          <li key={r.title} className="rounded-2xl border border-border bg-white p-5">
            <span className={`block h-1 w-10 rounded-full ${accentAt(i).strong}`} aria-hidden="true" />
            <h3 className="mt-4 font-semibold text-ink">{r.title}</h3>
            <p className="mt-1 text-sm leading-relaxed text-ink-muted">{r.text}</p>
          </li>
        ))}
      </ul>

      {groups.length > 0 && (
        <>
          <h2 className="mt-12 font-display text-xl font-semibold text-ink">What we sell</h2>
          <ul className="mt-5 flex flex-wrap gap-3">
            {groups.map((c) => (
              <li key={c.id}>
                <Link
                  to={`/?category=${c.slug}`}
                  className="inline-flex h-11 items-center rounded-full border border-border bg-white px-5 text-sm font-semibold text-ink transition hover:border-brand hover:text-brand"
                >
                  {c.name}
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}

      <div className="mt-12 flex flex-col items-start gap-4 rounded-2xl bg-brand-soft p-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="font-display text-lg font-semibold text-brand">Come and see us</p>
          <p className="text-sm text-ink-muted">
            Opening hours, map and directions are on{' '}
            <Link to="/contact" className="font-semibold text-brand underline-offset-4 hover:underline">
              Contact us
            </Link>
            .
          </p>
        </div>
        <a
          href={generalEnquiryLink()}
          target="_blank"
          rel="noreferrer"
          className="inline-flex h-11 items-center gap-2 rounded-full bg-brand px-5 text-sm font-semibold text-white transition hover:bg-brand-hover"
        >
          <WhatsAppIcon className="size-5" /> Chat on WhatsApp
        </a>
      </div>
    </Container>
  )
}
