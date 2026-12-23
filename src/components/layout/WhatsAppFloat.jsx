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
      className="fixed right-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-30 flex items-center gap-2 rounded-full bg-brand py-1.5 pr-4 pl-1.5 text-sm font-semibold text-white shadow-lift ring-2 ring-white transition hover:bg-brand-hover sm:right-6 sm:bottom-6 sm:gap-2.5 sm:pr-5 sm:text-base"
    >
      <WhatsAppIcon className="size-9 sm:size-11" />
      Chat with us
    </a>
  )
}
