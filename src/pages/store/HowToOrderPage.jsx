import { Link } from 'react-router-dom'
import { Banknote, MapPin, PackageCheck, Search, ShieldCheck, Truck } from 'lucide-react'
import Seo from '@/components/seo/Seo'
import Container from '@/components/ui/Container'
import WhatsAppIcon from '@/components/ui/WhatsAppIcon'
import { storeInfo } from '@/config/store'
import { INFO_PAGES } from '@/seo/meta'
import { generalEnquiryLink } from '@/utils/whatsapp'

const page = INFO_PAGES.howToOrder

// Only promises the shop already makes elsewhere on the site. Delivery prices outside
// the CBD and other payment options are answered on WhatsApp until the owner sets them.
const STEPS = [
  { icon: Search, title: 'Find what you want', text: 'Browse the shop or search. Each product shows its price, colours and warranty.' },
  {
    icon: WhatsAppIcon,
    title: 'Tap “Order on WhatsApp”',
    text: 'WhatsApp opens with the product, colour and price already written. Just press send.',
  },
  { icon: PackageCheck, title: 'Confirm and receive', text: 'We confirm it’s available and arrange delivery or pick-up. Cash on delivery is available.' },
]

function Section({ icon: Icon, title, children }) {
  return (
    <section className="flex gap-4 rounded-2xl border border-border bg-white p-5">
      <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-brand-soft text-brand">
        <Icon className="size-5" aria-hidden="true" />
      </span>
      <div className="min-w-0">
        <h2 className="font-display text-lg font-semibold text-ink">{title}</h2>
        <div className="mt-1.5 space-y-2 text-sm leading-relaxed text-ink-muted">{children}</div>
      </div>
    </section>
  )
}

export default function HowToOrderPage() {
  return (
    <Container className="py-10 lg:py-14">
      <Seo title={page.title} description={page.description} path={page.path} />

      <h1 className="font-display text-3xl font-bold tracking-tight text-ink">How to order</h1>
      <p className="mt-2 max-w-xl text-ink-muted">No account and no checkout. One WhatsApp message and we take it from there.</p>

      <ol className="mt-8 grid gap-4 md:grid-cols-3">
        {STEPS.map(({ icon: Icon, title, text }, i) => (
          <li key={title} className="rounded-2xl border border-border bg-white p-5">
            <div className="flex items-center gap-3">
              <span className="flex size-8 items-center justify-center rounded-full bg-brand text-sm font-bold text-white">{i + 1}</span>
              <Icon className={Icon === WhatsAppIcon ? 'size-7' : 'size-5 text-brand'} aria-hidden="true" />
            </div>
            <h2 className="mt-4 font-semibold text-ink">{title}</h2>
            <p className="mt-1 text-sm leading-relaxed text-ink-muted">{text}</p>
          </li>
        ))}
      </ol>

      <div className="mt-10 grid gap-4 lg:grid-cols-2">
        <Section icon={Truck} title="Delivery">
          <p>
            <strong className="text-ink">Free delivery within Nairobi CBD.</strong>
          </p>
          <p>Outside the CBD, send us your location on WhatsApp and we’ll tell you the cost and when it can reach you.</p>
        </Section>
        <Section icon={Banknote} title="Payment">
          <p>
            <strong className="text-ink">Cash on delivery is available.</strong> Pay when the item reaches you.
          </p>
          <p>Ask us on WhatsApp about other ways to pay.</p>
        </Section>
        <Section icon={MapPin} title="Pick up from the shop">
          <p>
            You can also collect your order at {storeInfo.addressLines.join(', ')}. See{' '}
            <Link to="/contact" className="font-semibold text-brand underline-offset-4 hover:underline">
              opening hours and directions
            </Link>
            .
          </p>
        </Section>
        <Section icon={ShieldCheck} title="Warranty">
          <p>Each product page shows its warranty, where it has one. If anything goes wrong, message us on WhatsApp.</p>
        </Section>
      </div>

      <div className="mt-10 flex flex-col items-start gap-4 rounded-2xl bg-brand-soft p-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="font-display text-lg font-semibold text-brand">Have a question first?</p>
          <p className="text-sm text-ink-muted">Send us a message and we’ll reply during opening hours.</p>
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
