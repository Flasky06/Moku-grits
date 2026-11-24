import { env } from '@/config/env'

// Public store details shown in the header, footer and contact page.
// Edit these values (or move them to Supabase later) to match the business.
export const storeInfo = {
  name: env.storeName,
  tagline: 'Phones • Gadgets • Accessories',
  // WhatsApp line used for orders and enquiries (digits only, international format).
  whatsappNumber: env.whatsappNumber,
  whatsappDisplay: '0746 158 694',
  // Calls line.
  phone: '0790 050 810',
  phoneHref: 'tel:+254790050810',
  email: 'mokugrits@gmail.com',
  address: 'Luthuli Street, Nairobi',
  hours: [
    { days: 'Mon – Fri', time: '8:00 – 18:00' },
    { days: 'Saturday', time: '9:00 – 16:00' },
    { days: 'Sunday', time: 'Closed' },
  ],
  // Selling points in the strip above the footer. `icon` is a Lucide icon name
  // mapped in FeatureStrip.jsx. Only list promises the business actually keeps.
  features: [
    { icon: 'MessageCircle', title: 'Order on WhatsApp', text: 'One message, no account' },
    { icon: 'Tag', title: 'Clear pricing', text: 'Prices shown upfront' },
    { icon: 'Phone', title: 'Call us', text: '0790 050 810' },
    { icon: 'MapPin', title: 'Visit our shop', text: 'Luthuli Street, Nairobi' },
  ],
}
