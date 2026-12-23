import { Link } from 'react-router-dom'
import Container from '@/components/ui/Container'
import OpenStatus from '@/components/layout/OpenStatus'
import { storeInfo } from '@/config/store'
import { generalEnquiryLink } from '@/utils/whatsapp'
import { directionsLink } from '@/utils/maps'

const YEAR = new Date().getFullYear()

// Plain text on the brand blue, everything lined up on the left: a bold column title,
// lighter subheadings ("Opening hours", "Contact"), then lines like "Phone: 0790 050 810".
// No icons, no logo, no see-through boxes.
const titleClass = 'font-display text-base font-semibold text-white'
const subheadingClass = 'text-sm text-white/65'
const lineClass = 'text-sm leading-relaxed text-white'
const linkClass = 'text-sm text-white/90 underline-offset-4 hover:text-white hover:underline'

const ABOUT_LINKS = [
  { to: '/about', label: 'About us' },
  { to: '/how-to-order', label: 'How to order' },
  { to: '/contact', label: 'Contact us' },
]

export default function SiteFooter() {
  return (
    <footer className="bg-brand text-left text-white">
      <div className="brand-stripe h-1" aria-hidden="true" />

      <Container className="grid gap-y-10 py-12 sm:grid-cols-2 sm:gap-x-10 lg:grid-cols-4 lg:gap-x-12 lg:py-14">
        {/* Visit us */}
        <section aria-labelledby="footer-visit">
          <h2 id="footer-visit" className={titleClass}>
            Visit us
          </h2>
          <h3 className={`mt-5 ${subheadingClass}`}>Address</h3>
          <div className="mt-2 space-y-0.5">
            {storeInfo.addressLines.map((line) => (
              <p key={line} className={lineClass}>
                {line}
              </p>
            ))}
          </div>
          <a href={directionsLink()} target="_blank" rel="noreferrer" className="mt-2 inline-block text-sm font-semibold underline underline-offset-4 hover:text-highlight">
            Get directions →
          </a>

          <h3 className={`mt-5 ${subheadingClass}`}>Delivery & payment</h3>
          <div className="mt-2 space-y-0.5">
            {storeInfo.delivery.map(({ text }) => (
              <p key={text} className={lineClass}>
                {text}
              </p>
            ))}
          </div>
        </section>

        {/* Opening hours */}
        <section aria-labelledby="footer-hours">
          <h2 id="footer-hours" className={titleClass}>
            Opening hours
          </h2>
          <div className="mt-5 space-y-0.5">
            {storeInfo.hours.map((h) => (
              <p key={h.days} className={lineClass}>
                {h.days}: {h.time}
              </p>
            ))}
          </div>
          <OpenStatus tone="dark" className="mt-2" />
        </section>

        {/* Contact: every way to reach us */}
        <section aria-labelledby="footer-contact">
          <h2 id="footer-contact" className={titleClass}>
            Contact
          </h2>
          <div className="mt-5 space-y-0.5">
            {storeInfo.phones.map((p) => (
              <p key={p.href} className={lineClass}>
                Phone:{' '}
                <a href={p.href} className="hover:underline">
                  {p.display}
                </a>
              </p>
            ))}
            <p className={lineClass}>
              WhatsApp:{' '}
              <a href={generalEnquiryLink()} target="_blank" rel="noreferrer" className="hover:underline">
                {storeInfo.whatsappDisplay}
              </a>
            </p>
            {storeInfo.email && (
              <p className={lineClass}>
                Email:{' '}
                <a href={`mailto:${storeInfo.email}`} className="break-all hover:underline">
                  {storeInfo.email}
                </a>
              </p>
            )}
          </div>
        </section>

        <nav aria-labelledby="footer-about">
          <h2 id="footer-about" className={titleClass}>
            About {storeInfo.name}
          </h2>
          <ul className="mt-4 space-y-1">
            {ABOUT_LINKS.map(({ to, label }) => (
              <li key={to}>
                <Link to={to} className={`inline-block py-1 ${linkClass}`}>
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </Container>

      {/* Extra space on phones, so the WhatsApp button never covers this line. */}
      <div className="border-t border-white/15">
        <Container className="pt-5 pb-20 text-center text-xs text-white/70 sm:pb-5">
          © {YEAR} {storeInfo.name}. All rights reserved.
        </Container>
      </div>
    </footer>
  )
}
