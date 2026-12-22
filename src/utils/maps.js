import { storeInfo } from '@/config/store'

const query = () => encodeURIComponent(storeInfo.mapQuery || storeInfo.addressLines.join(', '))

// Opens Google Maps (the app on phones) with directions to the shop.
export const directionsLink = () => `https://www.google.com/maps/dir/?api=1&destination=${query()}`
