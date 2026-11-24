import { MapPin, Phone, ShieldCheck, Tag, Truck } from 'lucide-react'
import WhatsAppIcon from '@/components/ui/WhatsAppIcon'
import Container from '@/components/ui/Container'
import { storeInfo } from '@/config/store'
import { accentAt } from '@/utils/accents'

// Icon names allowed in storeInfo.features.
// 'WhatsApp' shows the official WhatsApp badge.
const icons = { MapPin, Phone, ShieldCheck, Tag, Truck }

export default function FeatureStrip() {
  return (
    <section className="mt-16 bg-brand-soft">
      <Container className="grid grid-cols-2 gap-x-4 gap-y-6 py-8 lg:grid-cols-4">
        {storeInfo.features.map(({ icon, title, text }, i) => {
          const Icon = icons[icon] ?? Tag
          return (
            <div key={title} className="flex items-center gap-3">
              {icon === 'WhatsApp' ? (
                <WhatsAppIcon className="size-11" />
              ) : (
                <span className={`flex size-11 shrink-0 items-center justify-center rounded-full text-white ${accentAt(i).strong}`}>
                  <Icon className="size-5" aria-hidden="true" />
                </span>
              )}
              <span className="min-w-0">
                <span className="block text-sm font-semibold text-brand">{title}</span>
                <span className="block text-xs text-ink-muted">{text}</span>
              </span>
            </div>
          )
        })}
      </Container>
    </section>
  )
}
