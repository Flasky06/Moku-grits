import { Banknote, Mail, MapPin, Phone, Truck } from 'lucide-react'
import Container from '@/components/ui/Container'
import WhatsAppIcon from '@/components/ui/WhatsAppIcon'
import Logo from '@/components/ui/Logo'
import { storeInfo } from '@/config/store'
import { generalEnquiryLink } from '@/utils/whatsapp'

const YEAR = new Date().getFullYear()
const deliveryIcons = { Truck, Banknote }

// Phones: centred headings, full-width text. Tablets: centred headings over centred blocks.
// Large screens: each column lines up on its left edge.
function Column({ title, children, className = '', listClassName = 'space-y-2.5' }) {
  return (
    <div className={className}>
      <h2 className="mb-4 inline-block border-l-2 border-highlight pl-2 font-sans text-xs font-semibold tracking-widest text-white uppercase">{title}</h2>
      <ul className={`text-left text-sm text-white/90 sm:mx-auto sm:w-fit lg:mx-0 lg:w-auto ${listClassName}`}>{children}</ul>
    </div>
  )
}

// One contact line: icon on the left, text wrapping neatly beside it.
function ContactItem({ icon: Icon, href, external, children }) {
  const body = (
    <>
      <Icon className="mt-0.5 size-4 shrink-0 text-white/70" aria-hidden="true" />
      <span>{children}</span>
    </>
  )
  return (
    <li>
      {href ? (
        <a href={href} {...(external && { target: '_blank', rel: 'noreferrer' })} className="flex gap-2.5 hover:text-white hover:underline">
          {body}
        </a>
      ) : (
        <p className="flex gap-2.5">{body}</p>
      )}
    </li>
  )
}

export default function SiteFooter() {
  return (
    <footer className="bg-brand text-white">
      <div className="brand-stripe h-1" aria-hidden="true" />
      <Container className="grid gap-x-12 gap-y-10 py-14 text-center sm:grid-cols-2 lg:text-left lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)_minmax(0,1fr)]">
        <div className="sm:col-span-2 lg:col-span-1">
          <Logo variant="white" className="mx-auto h-14 lg:mx-0" />
          <p className="mt-3 text-left text-sm text-white/80 sm:mx-auto sm:max-w-xs lg:mx-0">Phones, gadgets and accessories in Nairobi. Order in one WhatsApp message.</p>
          <ul className="mt-4 space-y-1.5 text-left text-sm text-white/90 sm:mx-auto sm:w-fit lg:mx-0">
            {storeInfo.delivery.map(({ icon, text }) => {
              const Icon = deliveryIcons[icon] ?? Truck
              return (
                <li key={text} className="flex items-center gap-2">
                  <Icon className="size-4 shrink-0 text-highlight" aria-hidden="true" />
                  {text}
                </li>
              )
            })}
          </ul>
          <a
            href={generalEnquiryLink()}
            target="_blank"
            rel="noreferrer"
            className="mt-5 inline-flex h-10 items-center gap-2 rounded-full bg-white px-4 text-sm font-semibold text-brand hover:bg-brand-soft"
          >
            <WhatsAppIcon className="size-5" /> Chat on WhatsApp
          </a>
        </div>

        <Column title="Contact" listClassName="space-y-3">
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
        </Column>

        <Column title="Opening hours">
          {storeInfo.hours.map((h) => (
            <li key={h.days} className="grid grid-cols-[6rem_auto] gap-3">
              <span className="text-white/80">{h.days}</span>
              <span className="font-medium whitespace-nowrap text-white">{h.time}</span>
            </li>
          ))}
        </Column>
      </Container>
      <div className="border-t border-white/10">
        <Container className="py-5 text-center text-xs text-white/85">
          © {YEAR} {storeInfo.name}. All rights reserved.
        </Container>
      </div>
    </footer>
  )
}
