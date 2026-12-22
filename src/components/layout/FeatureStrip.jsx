import { MapPin, Phone, ShieldCheck, Tag, Truck } from 'lucide-react'
import WhatsAppIcon from '@/components/ui/WhatsAppIcon'
import { storeInfo } from '@/config/store'
import { accentAt } from '@/utils/accents'

// Icon names allowed in storeInfo.features.
// 'WhatsApp' shows the official WhatsApp badge.
const icons = { MapPin, Phone, ShieldCheck, Tag, Truck }

// One selling point: coloured icon, title and line of text.
function Feature({ icon, title, text, index }) {
  const Icon = icons[icon] ?? Tag
  return (
    <div className="flex shrink-0 items-center gap-3 pr-16">
      {icon === 'WhatsApp' ? (
        <WhatsAppIcon className="size-11" />
      ) : (
        <span className={`flex size-11 shrink-0 items-center justify-center rounded-full text-white ${accentAt(index).strong}`}>
          <Icon className="size-5" aria-hidden="true" />
        </span>
      )}
      <span className="whitespace-nowrap">
        <span className="block text-sm font-semibold text-brand">{title}</span>
        <span className="block text-xs text-ink-muted">{text}</span>
      </span>
    </div>
  )
}

// Slides right to left on its own and pauses under the mouse. The second copy is only
// there to make the loop seamless, so screen readers skip it. With "reduce motion"
// switched on, the row stays still and can be scrolled sideways instead.
export default function FeatureStrip() {
  // Each half holds the points twice, so it's wider than even a large screen and no gap shows.
  const items = [...storeInfo.features, ...storeInfo.features]
  return (
    <section aria-label="Why shop with us" className="marquee mt-16 overflow-hidden bg-brand-soft motion-reduce:overflow-x-auto">
      <div className="marquee-track flex w-max py-8">
        {[0, 1].map((copy) => (
          <ul key={copy} className="flex pl-16" aria-hidden={copy === 1 || undefined}>
            {items.map((f, i) => (
              <li key={i} aria-hidden={i >= storeInfo.features.length || undefined}>
                <Feature {...f} index={i % storeInfo.features.length} />
              </li>
            ))}
          </ul>
        ))}
      </div>
    </section>
  )
}
