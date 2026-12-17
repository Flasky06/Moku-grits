import { Banknote, Mail, MapPin, Phone, Truck } from 'lucide-react'
import Container from '@/components/ui/Container'
import WhatsAppIcon from '@/components/ui/WhatsAppIcon'
import Logo from '@/components/ui/Logo'
import { storeInfo } from '@/config/store'
import { generalEnquiryLink } from '@/utils/whatsapp'

const YEAR = new Date().getFullYear()
const deliveryIcons = { Truck, Banknote }

// Phones: centred headings, full-width text. Tablets: centred headings over centred blocks.
// Large screens: each column lines up on its left edge, with a faint divider between columns.
const COLUMN_DIVIDER = 'lg:border-l lg:border-white/10 lg:pl-10'
const BLOCK = 'text-left sm:mx-auto sm:w-fit lg:mx-0'

function Column({ title, children, className = '' }) {
  return (
    <div className={className}>
      <h2 className="mb-5 inline-block border-l-2 border-highlight pl-2 font-sans text-xs font-semibold tracking-widest text-white uppercase">{title}</h2>
      {children}
    </div>
  )
}

// One contact line: the icon in a small round badge, the text beside it.
function ContactItem({ icon: Icon, href, external, children }) {
  const body = (
    <>
      <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-white/10 text-white transition group-hover:bg-white/20">
        <Icon className="size-4" aria-hidden="true" />
      </span>
      <span className="min-w-0">{children}</span>
    </>
  )
  return (
    <li>
      {href ? (
        <a href={href} {...(external && { target: '_blank', rel: 'noreferrer' })} className="group flex items-center gap-3 hover:text-white">
          {body}
        </a>
      ) : (
        <p className="flex items-center gap-3">{body}</p>
      )}
    </li>
  )
}

export default function SiteFooter() {
  return (
    <footer className="bg-brand text-white">
      <div className="brand-stripe h-1" aria-hidden="true" />
      <Container className="grid gap-x-10 gap-y-12 py-14 text-center sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)_minmax(0,1fr)] lg:text-left">
        <div className="sm:col-span-2 lg:col-span-1">
          <Logo variant="white" className="mx-auto h-14 lg:mx-0" />
          <p className="mt-4 text-left text-sm leading-relaxed text-white/80 sm:mx-auto sm:max-w-xs lg:mx-0">
            Phones, gadgets and accessories in Nairobi. Order in one WhatsApp message.
          </p>
          <ul className="mt-4 flex flex-wrap gap-2 sm:justify-center lg:justify-start">
            {storeInfo.delivery.map(({ icon, text }) => {
              const Icon = deliveryIcons[icon] ?? Truck
              return (
                <li key={text} className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-white">
                  <Icon className="size-3.5 shrink-0 text-highlight" aria-hidden="true" />
                  {text}
                </li>
              )
            })}
          </ul>
          <a
            href={generalEnquiryLink()}
            target="_blank"
            rel="noreferrer"
            className="mt-6 inline-flex h-11 items-center gap-2 rounded-full bg-white px-5 text-sm font-semibold text-brand shadow-sm transition hover:bg-brand-soft"
          >
            <WhatsAppIcon className="size-5" /> Chat on WhatsApp
          </a>
        </div>

        <Column title="Contact" className={COLUMN_DIVIDER}>
          <ul className={`space-y-3 text-sm text-white/90 ${BLOCK}`}>
            {storeInfo.phones.map((p) => (
              <ContactItem key={p.href} icon={Phone} href={p.href}>
                <span className="whitespace-nowrap">{p.display}</span>
              </ContactItem>
            ))}
            {storeInfo.whatsappDisplay && (
              <ContactItem icon={WhatsAppIcon} href={generalEnquiryLink()} external>
                <span className="whitespace-nowrap">WhatsApp {storeInfo.whatsappDisplay}</span>
              </ContactItem>
            )}
            {storeInfo.email && (
              <ContactItem icon={Mail} href={`mailto:${storeInfo.email}`}>
                {storeInfo.email}
              </ContactItem>
            )}
            {storeInfo.addressLines.length > 0 && (
              <ContactItem icon={MapPin}>
                {storeInfo.addressLines.map((line) => (
                  <span key={line} className="block">
                    {line}
                  </span>
                ))}
              </ContactItem>
            )}
          </ul>
        </Column>

        <Column title="Opening hours" className={COLUMN_DIVIDER}>
          <dl className={`divide-y divide-white/10 overflow-hidden rounded-xl bg-white/5 text-sm ring-1 ring-white/10 sm:min-w-64 lg:max-w-xs ${BLOCK}`}>
            {storeInfo.hours.map((h) => (
              <div key={h.days} className="flex items-center justify-between gap-6 px-4 py-2.5">
                <dt className="text-white/80">{h.days}</dt>
                <dd className={`font-semibold whitespace-nowrap ${h.time === 'Closed' ? 'text-highlight' : 'text-white'}`}>{h.time}</dd>
              </div>
            ))}
          </dl>
        </Column>
      </Container>
      <div className="border-t border-white/10">
        <Container className="py-5 text-center text-xs text-white/80">
          © {YEAR} {storeInfo.name}. All rights reserved.
        </Container>
      </div>
    </footer>
  )
}
