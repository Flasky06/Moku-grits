import { env } from '@/config/env'

// Public store details shown in the header and footer.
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
  // Shown on two lines in the footer.
  addressLines: ['Obama Business Center, Shop No. 5', 'Munyu Road, Luthuli Junction'],
  // Google Maps search for the shop (used for "Get directions" and the map on Contact us).
  mapQuery: 'Obama Business Center, Munyu Road, Luthuli Junction, Nairobi',
  // `days` and `time` are shown as written. `dayNumbers` (0 = Sunday) with `open`/`close`
  // (24-hour, Nairobi time) drive the "Open now" label; leave `open` out on closed days.
  hours: [
    { days: 'Mon – Fri', time: '8:30 – 21:30', dayNumbers: [1, 2, 3, 4, 5], open: '08:30', close: '21:30' },
    { days: 'Saturday', time: '9:00 – 19:00', dayNumbers: [6], open: '09:00', close: '19:00' },
    { days: 'Sunday', time: 'Closed', dayNumbers: [0] },
  ],
  // Holidays the shop is closed all day (year-month-day). Add new ones each year; past dates do no harm.
  closedDates: ['2026-12-25', '2026-12-26', '2027-01-01'],
  // Minutes without any use before the Admin signs itself out.
  adminIdleMinutes: 30,
  // Delivery and payment promises shown under the order button on every product.
  // `icon` is 'Truck' or 'Banknote' (mapped in ProductDetailPage.jsx).
  delivery: [
    { icon: 'Truck', text: 'Free delivery within Nairobi CBD' },
    { icon: 'Banknote', text: 'Cash on delivery available' },
  ],
  // Selling points in the strip above the footer. `icon` is a Lucide icon name
  // mapped in FeatureStrip.jsx. Only list promises the business actually keeps.
  features: [
    { icon: 'WhatsApp', title: 'Order on WhatsApp', text: 'One message, no account' },
    { icon: 'Truck', title: 'Free CBD delivery', text: 'Cash on delivery available' },
    { icon: 'Phone', title: 'Call us', text: '0790 050 810 · 0746 158 694' },
    { icon: 'MapPin', title: 'Visit our shop', text: 'Obama Business Center, Luthuli Junction' },
  ],
}
