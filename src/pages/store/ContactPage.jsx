import { Clock, ExternalLink, Mail, MapPin, Phone } from 'lucide-react'
import Container from '@/components/ui/Container'
import WhatsAppIcon from '@/components/ui/WhatsAppIcon'
import { storeInfo } from '@/config/store'
import { generalEnquiryLink } from '@/utils/whatsapp'

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const toMinutes = (time) => {
  const [h, m] = time.split(':').map(Number)
  return h * 60 + m
}

// Today's row and whether the shop is open right now, in the shop's own time zone.
function shopStatus() {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-GB', { timeZone: storeInfo.timeZone, weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
      .formatToParts(new Date())
      .map((p) => [p.type, p.value]),
  )
  const day = WEEKDAYS.indexOf(parts.weekday)
  const now = Number(parts.hour) * 60 + Number(parts.minute)
  const today = storeInfo.hours.find((h) => h.weekdays.includes(day))
  if (!today?.opens) return { today, open: false, text: 'Closed today' }
  if (now < toMinutes(today.opens)) return { today, open: false, text: `Closed · opens ${today.opens}` }
  if (now < toMinutes(today.closes)) return { today, open: true, text: `Open now · closes ${today.closes}` }
  return { today, open: false, text: 'Closed for today' }
}

export default function ContactPage() {
  const status = shopStatus()
  const mapQuery = encodeURIComponent(`${storeInfo.address}, Nairobi`)

  const channels = [
    ...storeInfo.phones.map((p) => ({ icon: Phone, label: 'Call', value: p.display, href: p.href, action: 'Tap to call' })),
    storeInfo.whatsappDisplay && { icon: WhatsAppIcon, label: 'WhatsApp', value: storeInfo.whatsappDisplay, href: generalEnquiryLink(), action: 'Start a chat', external: true },
    storeInfo.email && { icon: Mail, label: 'Email', value: storeInfo.email, href: `mailto:${storeInfo.email}`, action: 'Send an email' },
  ].filter(Boolean)

  return (
    <>
      <section className="border-b border-border bg-brand-soft">
        <Container className="max-w-5xl py-10 sm:py-14">
          <p className="text-sm font-semibold text-brand">Contact us</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight sm:text-4xl">Get in touch</h1>
          <p className="mt-3 max-w-xl text-ink-muted">
            Questions about a product, stock or delivery? WhatsApp is the fastest way to reach us. You can also call, email or visit the shop.
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <a
              href={generalEnquiryLink()}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full sm:w-auto bg-brand px-6 font-semibold text-white hover:bg-brand-hover"
            >
              <WhatsAppIcon className="size-5" /> Chat on WhatsApp
            </a>
            <a
              href={storeInfo.phones[0].href}
              className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full sm:w-auto border border-border-strong bg-white px-6 font-semibold hover:border-ink-subtle"
            >
              <Phone className="size-4" /> Call {storeInfo.phones[0].display}
            </a>
          </div>
        </Container>
      </section>

      <Container className="grid max-w-5xl gap-6 py-10 sm:py-12 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:items-start">
        <div className="space-y-6">
          <section aria-labelledby="reach-us">
            <h2 id="reach-us" className="text-lg font-semibold">Reach us</h2>
            <ul className="mt-3 grid gap-3 sm:grid-cols-2">
              {channels.map(({ icon: Icon, label, value, href, action, external }) => (
                <li key={href}>
                  <a
                    href={href}
                    {...(external && { target: '_blank', rel: 'noreferrer' })}
                    className="group flex h-full items-center gap-3 rounded-2xl border border-border bg-white p-4 transition hover:border-brand"
                  >
                    <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-brand-soft text-brand">
                      <Icon className="size-5" aria-hidden="true" />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-xs text-ink-subtle">{label}</span>
                      <span className="block truncate font-semibold">{value}</span>
                      <span className="block text-xs text-brand group-hover:underline">{action}</span>
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </section>

          <section aria-labelledby="visit-us" className="overflow-hidden rounded-2xl border border-border bg-white">
            <iframe
              title={`Map showing ${storeInfo.address}`}
              src={`https://www.google.com/maps?q=${mapQuery}&output=embed`}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              className="aspect-[16/9] w-full border-0 bg-surface-raised"
            />
            <div className="flex flex-wrap items-start justify-between gap-4 p-4 sm:p-5">
              <div className="flex gap-3">
                <MapPin className="mt-0.5 size-5 shrink-0 text-brand" aria-hidden="true" />
                <div>
                  <h2 id="visit-us" className="font-semibold">Visit our shop</h2>
                  <p className="mt-0.5 text-sm text-ink-muted">
                    {storeInfo.addressLines.map((line) => (
                      <span key={line} className="block">
                        {line}
                      </span>
                    ))}
                  </p>
                </div>
              </div>
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${mapQuery}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-10 items-center gap-1.5 rounded-full border border-border-strong px-4 text-sm font-semibold hover:border-ink-subtle"
              >
                Get directions <ExternalLink className="size-3.5" aria-hidden="true" />
              </a>
            </div>
          </section>
        </div>

        <section aria-labelledby="hours" className="rounded-2xl border border-border bg-white p-5 lg:sticky lg:top-24">
          <div className="flex items-center gap-2">
            <Clock className="size-5 text-brand" aria-hidden="true" />
            <h2 id="hours" className="font-semibold">Opening hours</h2>
          </div>
          <p
            className={`mt-3 inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold ${
              status.open ? 'bg-green-50 text-green-700' : 'bg-surface-raised text-ink-muted'
            }`}
          >
            <span className={`size-2 rounded-full ${status.open ? 'bg-green-600' : 'bg-ink-subtle'}`} aria-hidden="true" />
            {status.text}
          </p>
          <dl className="mt-4 space-y-1 text-sm">
            {storeInfo.hours.map((h) => {
              const isToday = h === status.today
              return (
                <div key={h.days} className={`flex justify-between rounded-lg px-3 py-2 ${isToday ? 'bg-brand-soft font-semibold' : ''}`}>
                  <dt className={isToday ? 'text-ink' : 'text-ink-muted'}>
                    {h.days}
                    {isToday && <span className="ml-2 text-xs font-medium text-brand">Today</span>}
                  </dt>
                  <dd className={h.opens ? 'font-medium' : 'text-ink-subtle'}>{h.time}</dd>
                </div>
              )
            })}
          </dl>
        </section>
      </Container>
    </>
  )
}
