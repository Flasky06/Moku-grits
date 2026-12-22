import { Link } from 'react-router-dom'
import Seo from '@/components/seo/Seo'
import Container from '@/components/ui/Container'
import OpenStatus from '@/components/layout/OpenStatus'
import { storeInfo } from '@/config/store'
import { INFO_PAGES, SITE_NAME, SITE_URL } from '@/seo/meta'
import { openingHoursJsonLd } from '@/utils/openingHours'
import { directionsLink } from '@/utils/maps'
import { generalEnquiryLink } from '@/utils/whatsapp'

const page = INFO_PAGES.contact

// Tells Google the shop's address, phone and hours (helps Maps and "near me" searches).
const shopJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'ElectronicsStore',
  name: SITE_NAME,
  url: SITE_URL,
  image: `${SITE_URL}/brand/logo-stacked.png`,
  telephone: storeInfo.phones[0]?.href.replace('tel:', ''),
  email: storeInfo.email,
  address: {
    '@type': 'PostalAddress',
    streetAddress: storeInfo.addressLines.join(', '),
    addressLocality: 'Nairobi',
    addressCountry: 'KE',
  },
  openingHoursSpecification: openingHoursJsonLd(storeInfo.hours),
}

// Laid out as plain text: a grey subheading, then lines like "Phone: 0790 050 810".
// Everything lines up on the left, in columns on wider screens.
const subheadingClass = 'text-base text-ink-subtle'
const linkClass = 'font-medium text-ink underline-offset-4 hover:text-brand hover:underline'

function Block({ title, children }) {
  return (
    <div>
      <h2 className={subheadingClass}>{title}</h2>
      <div className="mt-2 space-y-1 text-lg leading-relaxed text-ink">{children}</div>
    </div>
  )
}

export default function ContactPage() {
  return (
    <Container className="py-10 text-left lg:py-14">
      <Seo title={page.title} description={page.description} path={page.path} jsonLd={shopJsonLd} />

      <h1 className="font-display text-3xl font-bold tracking-tight text-ink">Contact us</h1>
      <p className="mt-2 max-w-xl text-ink-muted">The quickest way to reach us is WhatsApp. You can also call, email or visit the shop.</p>

      <div className="mt-10">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-3">
          <Block title="Opening hours">
            {storeInfo.hours.map((h) => (
              <p key={h.days}>
                {h.days}: <span className="font-semibold">{h.time}</span>
              </p>
            ))}
            <OpenStatus className="mt-2" />
          </Block>

          <Block title="Get in touch">
            {storeInfo.phones.map((p) => (
              <p key={p.href}>
                Phone:{' '}
                <a href={p.href} className={linkClass}>
                  {p.display}
                </a>
              </p>
            ))}
            <p>
              WhatsApp:{' '}
              <a href={generalEnquiryLink()} target="_blank" rel="noreferrer" className={linkClass}>
                {storeInfo.whatsappDisplay}
              </a>
            </p>
            {storeInfo.email && (
              <p>
                Email:{' '}
                <a href={`mailto:${storeInfo.email}`} className={linkClass}>
                  {storeInfo.email}
                </a>
              </p>
            )}
          </Block>

          <Block title="Address">
            {storeInfo.addressLines.map((line) => (
              <p key={line}>{line}</p>
            ))}
            <p>
              <a href={directionsLink()} target="_blank" rel="noreferrer" className="text-base font-semibold text-brand underline underline-offset-4">
                Get directions →
              </a>
            </p>
          </Block>

          <p className="text-sm text-ink-muted sm:col-span-2 lg:col-span-3">
            New to ordering with us? See{' '}
            <Link to="/how-to-order" className="font-semibold text-brand underline-offset-4 hover:underline">
              how to order
            </Link>
            .
          </p>
        </div>

      </div>
    </Container>
  )
}
