import { Link } from 'react-router-dom'
import Container from '@/components/ui/Container'
import WhatsAppIcon from '@/components/ui/WhatsAppIcon'
import Logo from '@/components/ui/Logo'
import { storeInfo } from '@/config/store'
import { useCategories } from '@/hooks/useCatalogue'
import { topLevel } from '@/utils/categories'
import { generalEnquiryLink } from '@/utils/whatsapp'

const YEAR = new Date().getFullYear()

function Column({ title, children, className = '' }) {
  return (
    <div className={className}>
      <h2 className="mb-3 border-l-2 border-highlight pl-2 font-sans text-xs font-semibold tracking-wider text-white uppercase">{title}</h2>
      <ul className="space-y-2.5 text-sm text-white/90">{children}</ul>
    </div>
  )
}

export default function SiteFooter() {
  const { categories } = useCategories()

  return (
    <footer className="bg-brand text-white">
      <div className="brand-stripe h-1" aria-hidden="true" />
      <Container className="grid grid-cols-2 gap-x-6 gap-y-10 py-12 lg:grid-cols-4">
        <div className="col-span-2 lg:col-span-1">
          <Logo variant="white" className="h-14" />
          <a
            href={generalEnquiryLink()}
            target="_blank"
            rel="noreferrer"
            className="mt-5 inline-flex h-10 items-center gap-2 rounded-full bg-white px-4 text-sm font-semibold text-brand hover:bg-brand-soft"
          >
            <WhatsAppIcon className="size-5" /> Chat on WhatsApp
          </a>
        </div>

        <Column title="Shop">
          <li>
            <Link to="/" className="hover:text-white">All products</Link>
          </li>
          {topLevel(categories).map((c) => (
            <li key={c.id}>
              <Link to={`/?category=${c.slug}`} className="hover:text-white">{c.name}</Link>
            </li>
          ))}
        </Column>

        <Column title="Contact">
          {storeInfo.phones.map((p) => (
            <li key={p.href}>
              <a href={p.href} className="hover:text-white">Call {p.display}</a>
            </li>
          ))}
          {storeInfo.whatsappDisplay && (
            <li>
              <a href={generalEnquiryLink()} target="_blank" rel="noreferrer" className="hover:text-white">
                WhatsApp {storeInfo.whatsappDisplay}
              </a>
            </li>
          )}
          {storeInfo.email && (
            <li>
              <a href={`mailto:${storeInfo.email}`} className="hover:text-white">{storeInfo.email}</a>
            </li>
          )}
          {storeInfo.address && <li>{storeInfo.address}</li>}
          <li>
            <Link to="/contact" className="hover:text-white">All contact details</Link>
          </li>
        </Column>

        <Column title="Opening hours" className="col-span-2 sm:col-span-1">
          {storeInfo.hours.map((h) => (
            <li key={h.days} className="flex justify-between gap-4 sm:block">
              <span>{h.days}</span> <span className="text-white sm:ml-1">{h.time}</span>
            </li>
          ))}
        </Column>
      </Container>
      <div className="border-t border-white/10">
        <Container className="py-5 text-xs text-white/85">
          © {YEAR} {storeInfo.name}. All rights reserved.
        </Container>
      </div>
    </footer>
  )
}
