import { Clock, Mail, MapPin, Phone } from 'lucide-react'
import Container from '@/components/ui/Container'
import WhatsAppIcon from '@/components/ui/WhatsAppIcon'
import { storeInfo } from '@/config/store'
import { generalEnquiryLink } from '@/utils/whatsapp'

export default function ContactPage() {
  const details = [
    ...storeInfo.phones.map((p) => ({ icon: Phone, label: 'Call', value: p.display, href: p.href })),
    storeInfo.whatsappDisplay && { icon: WhatsAppIcon, label: 'WhatsApp', value: storeInfo.whatsappDisplay, href: generalEnquiryLink(), external: true },
    storeInfo.email && { icon: Mail, label: 'Email', value: storeInfo.email, href: `mailto:${storeInfo.email}` },
    storeInfo.address && { icon: MapPin, label: 'Location', value: storeInfo.address },
  ].filter(Boolean)

  return (
    <Container className="max-w-2xl py-8 sm:py-12">
      <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Get in touch</h1>
      <p className="mt-2 text-ink-muted">The fastest way to reach us is WhatsApp. You can also call or email us.</p>

      <a
        href={generalEnquiryLink()}
        target="_blank"
        rel="noreferrer"
        className="mt-6 flex h-13 items-center justify-center gap-2 rounded-full bg-brand font-semibold text-white hover:bg-brand-hover"
      >
        <WhatsAppIcon className="size-6" /> Chat on WhatsApp
      </a>

      <ul className="mt-10 divide-y divide-border rounded-2xl border border-border">
        {details.map(({ icon: Icon, label, value, href, external }) => (
          <li key={href ?? label} className="flex items-center gap-4 p-4">
            <Icon className="size-5 shrink-0 text-ink-muted" aria-hidden="true" />
            <div>
              <p className="text-xs text-ink-subtle">{label}</p>
              {href ? (
                <a href={href} {...(external && { target: '_blank', rel: 'noreferrer' })} className="font-medium hover:underline">
                  {value}
                </a>
              ) : (
                <p className="font-medium">{value}</p>
              )}
            </div>
          </li>
        ))}
        <li className="flex gap-4 p-4">
          <Clock className="mt-0.5 size-5 shrink-0 text-ink-muted" aria-hidden="true" />
          <div className="flex-1">
            <p className="text-xs text-ink-subtle">Opening hours</p>
            <dl className="mt-1 space-y-1 text-sm">
              {storeInfo.hours.map((h) => (
                <div key={h.days} className="flex justify-between">
                  <dt className="text-ink-muted">{h.days}</dt>
                  <dd className="font-medium">{h.time}</dd>
                </div>
              ))}
            </dl>
          </div>
        </li>
      </ul>
    </Container>
  )
}
