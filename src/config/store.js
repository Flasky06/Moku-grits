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
  hours: [
    { days: 'Mon – Fri', time: '8:30 – 21:30' },
    { days: 'Saturday', time: '9:00 – 19:00' },
    { days: 'Sunday', time: 'Closed' },
  ],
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
