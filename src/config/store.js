import { env } from '@/config/env'

// Leave opens/closes out for a closed day.
function openingHours(days, weekdays, opens = null, closes = null) {
  return { days, weekdays, opens, closes, time: opens ? `${opens} – ${closes}` : 'Closed' }
}

// Public store details shown in the header, footer and contact page.
// Edit these values (or move them to Supabase later) to match the business.
export const storeInfo = {
  name: env.storeName,
  tagline: 'Phones • Gadgets • Accessories',
  // WhatsApp line used for orders and enquiries (digits only, international format).
  whatsappNumber: env.whatsappNumber,
  whatsappDisplay: '0790 050 810',
  // Call lines.
  phones: [
    { display: '0790 050 810', href: 'tel:+254790050810' },
    { display: '0746 158 694', href: 'tel:+254746158694' },
  ],
  email: 'mokugrits@gmail.com',
  address: 'Obama Business Center, Shop No. 5, Munyu Road, Luthuli Junction',
  // Weekdays: 0 = Sunday … 6 = Saturday. Times are 24-hour, Nairobi time.
  hours: [
    openingHours('Mon – Fri', [1, 2, 3, 4, 5], '8:30', '21:30'),
    openingHours('Saturday', [6], '9:00', '19:00'),
    openingHours('Sunday', [0]),
  ],
  timeZone: 'Africa/Nairobi',
  // Selling points in the strip above the footer. `icon` is a Lucide icon name
  // mapped in FeatureStrip.jsx. Only list promises the business actually keeps.
  features: [
    { icon: 'WhatsApp', title: 'Order on WhatsApp', text: 'One message, no account' },
    { icon: 'Tag', title: 'Clear pricing', text: 'Prices shown upfront' },
    { icon: 'Phone', title: 'Call us', text: '0790 050 810 · 0746 158 694' },
    { icon: 'MapPin', title: 'Visit our shop', text: 'Obama Business Center, Luthuli Junction' },
  ],
}
