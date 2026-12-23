import { useLocation } from 'react-router-dom'
import WhatsAppIcon from '@/components/ui/WhatsAppIcon'
import { generalEnquiryLink } from '@/utils/whatsapp'

// "Chat with us" WhatsApp button in the bottom corner of the shop. Product pages have their own
// WhatsApp button, which writes the order for that product, so it stays out of the way there.
export default function WhatsAppFloat() {
  const { pathname } = useLocation()
  if (pathname.startsWith('/products/')) return null

  return (
    <a
      href={generalEnquiryLink()}
      target="_blank"
      rel="noreferrer"
      aria-label="Chat with us on WhatsApp"
      className="fixed right-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-30 flex items-center gap-1.5 rounded-full bg-brand p-1 pr-3 text-[13px] font-semibold text-white shadow-lift ring-2 ring-white transition hover:bg-brand-hover sm:right-6 sm:bottom-6"
    >
      <WhatsAppIcon className="size-9 sm:size-8" />
      Chat with us
    </a>
  )
}
