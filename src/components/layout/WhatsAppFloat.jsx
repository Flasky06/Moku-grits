import { useLocation } from 'react-router-dom'
import WhatsAppIcon from '@/components/ui/WhatsAppIcon'
import { generalEnquiryLink } from '@/utils/whatsapp'

// Round WhatsApp button in the bottom corner of the shop. Product pages have their own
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
      title="Chat with us on WhatsApp"
      className="fixed right-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-30 rounded-full shadow-lift transition hover:scale-105 sm:right-6 sm:bottom-6"
    >
      <WhatsAppIcon className="size-13 sm:size-14" />
    </a>
  )
}
