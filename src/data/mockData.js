// Mock catalogue used until Supabase credentials are configured.
// Field names mirror the Supabase tables so the switch needs no changes in components.
// Categories follow the client's proposed structure (groups → subcategories); brands are
// the client's list. Prices are sample values and some photos are shared between products.

const img = (id) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=900&q=80`

// Client's category structure. Groups have parent_id null; order follows the client's list.
// Their list was cut off after "Smart Devices & Wearables → Smartwatches"; add the rest in the admin.
export const categoryTree = [
  ['Smartphones & Tablets', ['Smartphones', 'Android Tablets', 'iPads', 'Smartphone Accessories', 'Tablet Accessories']],
  [
    'Mobile Accessories',
    [
      'Phone Chargers & Adapters',
      'Charging Cables',
      'Power Banks',
      'Phone Cases & Covers',
      'Screen Protectors',
      'Wireless Chargers',
      'Car Phone Holders',
      'Phone Cooling Fans',
      'Universal Travel Adapters',
    ],
  ],
  [
    'Audio & Entertainment',
    ['Wireless Earbuds', 'Bluetooth Headphones', 'Neckband Earphones', 'Bluetooth Speakers', 'Portable Speakers', 'Home Audio Systems', 'Soundbars', 'Microphones'],
  ],
  [
    'Computers & Accessories',
    [
      'Laptops & Computers',
      'Keyboards',
      'Computer Mice',
      'Keyboard & Mouse Combos',
      'Laptop Stands',
      'Laptop Bags',
      'USB Hubs & Adapters',
      'Webcams',
      'Computer Cables',
      'Networking Devices',
      'Storage Devices',
    ],
  ],
  ['Smart Devices & Wearables', ['Smartwatches']],
]

const slugify = (s) =>
  s
    .toLowerCase()
    .replace(/&/g, 'and')
    .replace(/"/g, '-inch')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')

export const mockCategories = categoryTree.flatMap(([group, children], g) => {
  const groupId = `cat-${slugify(group)}`
  return [
    { id: groupId, name: group, slug: slugify(group), parent_id: null, position: g + 1 },
    ...children.map((name, c) => ({ id: `cat-${slugify(name)}`, name, slug: slugify(name), parent_id: groupId, position: c + 1 })),
  ]
})

const cat = (name) => `cat-${slugify(name)}`
const brandId = (name) => `brand-${slugify(name)}`
const colorId = (name) => `color-${slugify(name)}`

// Photo ids, named so rows below stay readable.
const photo = {
  galaxyUltra: '1610945415295-d9bbf067e59c',
  androidDark: '1598327105666-5b89351aff97',
  phoneOnWood: '1585060544812-6b45742d762f',
  phoneOnDesk: '1586953208448-b95a79798f07',
  iphone13Pro: '1632661674596-df8be070a5c5',
  iphoneBack: '1592750475338-74b7b21085ab',
  pixelAndIphone: '1580910051074-3eb694886505',
  ipad: '1544244015-0df4b3ffc6b0',
  usbCharger: '1583863788434-e58a36330cf0',
  powerBank: '1609091839311-d5365f9ff1c5',
  caseBlack: '1601593346740-925612772716',
  caseLeather: '1592899677977-9c10ca588bbd',
  wirelessCharger: '1615526675159-e248c3021d3f',
  earbudsMixed: '1590658268037-6bf12165a8df',
  earbudsBlack: '1606220588913-b3aacb4d2f46',
  airpodsPro: '1572569511254-d8f925fe2cbb',
  headphones: '1505740420928-5e560c06d30e',
  portableSpeaker: '1608043152269-423dbba4e7e1',
  bookshelfSpeaker: '1545454675-3531b543be5d',
  microphone: '1590602847861-f357a9332bbc',
  macbookDesk: '1496181133206-80ce9b88a853',
  macbookDark: '1517336714731-489689fd1ca8',
  imac: '1527443224154-c4a3942d3acf',
  mechKeyboard: '1618384887929-16ec33fab9ef',
  keyboard: '1587829741301-dc798b83add3',
  mouse: '1527814050087-3793815479db',
  webcam: '1623949556303-b0d17d198863',
  usbHub: '1616578273461-3a99ce422de6',
  ethernet: '1544197150-b99a580bb7a8',
  router: '1606904825846-647eb07f5be2',
  backpack: '1553062407-98eeb64c6a62',
  smartwatchBlack: '1546868871-7041f2a55e12',
  appleWatch: '1579586337278-3befd40fd17a',
}

// Compact rows: [brand, name, subcategory, price, inStock, featured, photo, description]
const rows = [
  // Smartphones & Tablets
  ['Samsung', 'Samsung Galaxy S23 Ultra 256GB', 'Smartphones', 135000, true, true, photo.galaxyUltra,
    '6.8" Dynamic AMOLED display, 200MP camera with 100x Space Zoom, built-in S Pen and a 5000mAh battery.'],
  ['Samsung', 'Samsung Galaxy A15 128GB', 'Smartphones', 18500, true, false, photo.phoneOnWood,
    '6.5" Super AMOLED display, 50MP triple camera and a 5000mAh battery with 25W charging.'],
  ['Apple', 'Apple iPhone 15 Pro Max', 'Smartphones', 185000, true, true, photo.iphoneBack,
    'Titanium design, A17 Pro chip, 48MP main camera with 5x telephoto and USB-C.'],
  ['Apple', 'Apple iPhone 13 Pro 128GB', 'Smartphones', 98000, true, false, photo.iphone13Pro,
    '6.1" Super Retina XDR display with ProMotion, triple 12MP camera system and A15 Bionic chip.'],
  ['Tecno', 'Tecno Spark 20 Pro 256GB', 'Smartphones', 21500, true, false, photo.phoneOnWood,
    '6.78" FHD+ 120Hz display, 108MP camera, 8GB RAM and 33W fast charging.'],
  ['Tecno', 'Tecno Camon 20 Pro 256GB', 'Smartphones', 29500, true, false, photo.androidDark,
    '6.67" AMOLED display, 64MP RGBW camera with OIS and 45W fast charging.'],
  ['Infinix', 'Infinix Hot 40i 128GB', 'Smartphones', 14800, true, false, photo.phoneOnDesk,
    '6.56" 90Hz display, 50MP camera, 8GB RAM (4GB + 4GB extended) and 18W charging.'],
  ['Infinix', 'Infinix Note 30 256GB', 'Smartphones', 24500, true, false, photo.androidDark,
    '6.78" 120Hz display, JBL-tuned dual speakers and 45W all-round fast charging.'],
  ['Xiaomi', 'Xiaomi Redmi Note 13 Pro 256GB', 'Smartphones', 34500, true, true, photo.androidDark,
    '6.67" AMOLED 120Hz display, 200MP main camera and 67W turbo charging.'],
  ['Oppo', 'Oppo A78 128GB', 'Smartphones', 27500, true, false, photo.phoneOnWood,
    '6.43" AMOLED display, 50MP camera and 67W SUPERVOOC flash charging.'],
  ['Vivo', 'Vivo Y36 128GB', 'Smartphones', 24999, true, false, photo.phoneOnDesk,
    '6.64" 90Hz display, 50MP camera, 44W FlashCharge and a glass-finish back.'],
  ['Google', 'Google Pixel 7 128GB', 'Smartphones', 62000, false, false, photo.pixelAndIphone,
    'Google Tensor G2, 50MP camera with Night Sight and Magic Eraser, clean Android.'],
  ['Samsung', 'Samsung Galaxy Tab A9 64GB', 'Android Tablets', 21000, true, false, photo.ipad,
    '8.7" display, Dolby Atmos speakers and a slim metal body.'],
  ['Xiaomi', 'Xiaomi Redmi Pad SE 128GB', 'Android Tablets', 24000, true, false, photo.ipad,
    '11" FHD+ 90Hz display, quad speakers and an 8000mAh battery.'],
  ['Apple', 'Apple iPad 10th Gen 64GB', 'iPads', 62000, true, false, photo.ipad,
    '10.9" Liquid Retina display, A14 Bionic chip, USB-C and landscape front camera.'],

  // Mobile Accessories
  ['Oraimo', 'Oraimo 20W PD Fast Charger', 'Phone Chargers & Adapters', 1500, true, true, photo.usbCharger,
    'USB-C Power Delivery wall charger for fast, safe charging of phones and earbuds.'],
  ['Apple', 'Apple 20W USB-C Power Adapter', 'Phone Chargers & Adapters', 3500, true, false, photo.usbCharger,
    'Fast charging for iPhone and iPad. Cable sold separately.'],
  ['Anker', 'Anker Nano 20W USB-C Charger', 'Phone Chargers & Adapters', 2800, true, false, photo.usbCharger,
    'Compact 20W charger with PowerIQ 3.0 for fast charging in a pocket-size body.'],
  ['Aldeepo', 'Aldeepo USB-C Fast Charging Cable 1m', 'Charging Cables', 600, true, false, photo.usbCharger,
    'Braided USB-C cable supporting fast charging and data transfer.'],
  ['Xiaomi', 'Xiaomi Fast Charge Power Bank', 'Power Banks', 2200, true, false, photo.powerBank,
    '18W fast charging, dual USB-A outputs and USB-C input. Charges a phone 4–5 times.'],
  ['Amaya', 'Amaya 10000mAh Slim Power Bank', 'Power Banks', 1800, true, false, photo.powerBank,
    'Slim, pocket-friendly power bank with dual outputs and LED charge indicator.'],
  ['UGREEN', 'UGREEN Carbon Fibre Phone Case', 'Phone Cases & Covers', 1200, true, false, photo.caseBlack,
    'Ultra-thin aramid-fibre case with a matte, fingerprint-resistant finish.'],
  ['Sinny', 'Sinny Leather Phone Case', 'Phone Cases & Covers', 900, true, false, photo.caseLeather,
    'Soft-touch leather-feel case with raised edges to protect the screen and camera.'],
  ['UGREEN', 'UGREEN 15W Magnetic Wireless Charger', 'Wireless Chargers', 2600, true, false, photo.wirelessCharger,
    'Magnetic 15W fast wireless charging pad for Qi-enabled phones and earbuds.'],

  // Audio & Entertainment
  ['Oraimo', 'Oraimo FreePods 4 Earbuds', 'Wireless Earbuds', 3999, true, true, photo.earbudsBlack,
    'Hybrid ANC true wireless earbuds with deep bass and up to 35.5 hours of playtime.'],
  ['Soundcore', 'Soundcore Liberty 4 NC Earbuds', 'Wireless Earbuds', 11500, true, false, photo.earbudsBlack,
    'Adaptive noise cancelling, LDAC hi-res audio and up to 50 hours with the case.'],
  ['Apple', 'Apple AirPods Pro (2nd Gen)', 'Wireless Earbuds', 34000, true, false, photo.airpodsPro,
    'Active noise cancellation, Adaptive Audio and a USB-C MagSafe charging case.'],
  ['Samsung', 'Samsung Galaxy Buds FE', 'Wireless Earbuds', 9500, true, false, photo.earbudsMixed,
    'Active noise cancellation, comfortable wing-tip fit and up to 21 hours with the case.'],
  ['Oraimo', 'Oraimo BoomPop 2 Headphones', 'Bluetooth Headphones', 2800, true, false, photo.headphones,
    'Over-ear wireless headphones with massive bass and up to 50 hours of playtime.'],
  ['Sony', 'Sony WH-CH520 Wireless Headphones', 'Bluetooth Headphones', 7500, true, false, photo.headphones,
    'Lightweight on-ear headphones with up to 50 hours of battery and quick charging.'],
  ['JBL', 'JBL Flip 6 Portable Speaker', 'Bluetooth Speakers', 16500, true, true, photo.portableSpeaker,
    'Waterproof (IP67) portable speaker with bold JBL Pro Sound and 12 hours of playtime.'],
  ['Havit', 'Havit 2.0 Bookshelf Speakers', 'Home Audio Systems', 6500, true, false, photo.bookshelfSpeaker,
    'Powered wooden bookshelf speakers with Bluetooth and AUX inputs and a remote.'],
  ['BOYA', 'BOYA BY-PM700 USB Microphone', 'Microphones', 8500, true, false, photo.microphone,
    'USB condenser microphone with multiple pickup patterns for podcasts, streaming and calls.'],

  // Computers & Accessories
  ['Apple', 'Apple MacBook Air M2 13" 256GB', 'Laptops & Computers', 145000, true, true, photo.macbookDesk,
    '13.6" Liquid Retina display, Apple M2 chip, 8GB unified memory and up to 18 hours of battery.'],
  ['Apple', 'Apple MacBook Pro 14" M3 512GB', 'Laptops & Computers', 230000, true, false, photo.macbookDark,
    '14.2" Liquid Retina XDR display, M3 chip, 8GB memory and 512GB SSD.'],
  ['Apple', 'Apple iMac 24" M3 256GB', 'Laptops & Computers', 210000, false, false, photo.imac,
    '24" 4.5K Retina display, M3 chip, 1080p camera and studio-quality microphones.'],
  ['Redragon', 'Redragon K617 Fizz 60% Mechanical Keyboard', 'Keyboards', 5500, true, false, photo.mechKeyboard,
    'Compact 61-key wired mechanical keyboard with hot-swappable switches and RGB.'],
  ['Apple', 'Apple Magic Keyboard', 'Keyboards', 14000, true, false, photo.keyboard,
    'Wireless, rechargeable keyboard with a slim profile and comfortable, stable keys.'],
  ['Logitech', 'Logitech G305 Wireless Gaming Mouse', 'Computer Mice', 5200, true, false, photo.mouse,
    'LIGHTSPEED wireless, HERO sensor and up to 250 hours on a single AA battery.'],
  ['Logitech', 'Logitech StreamCam Webcam', 'Webcams', 18500, true, false, photo.webcam,
    'Full HD 1080p at 60fps with auto-focus and smart framing for streaming and calls.'],
  ['UGREEN', 'UGREEN 5-in-1 USB-C Hub', 'USB Hubs & Adapters', 3800, true, false, photo.usbHub,
    '4K HDMI, two USB-A 3.0 ports, SD/TF card reader and 100W pass-through charging.'],
  ['UGREEN', 'UGREEN Cat 6 Ethernet Cable 5m', 'Computer Cables', 900, true, false, photo.ethernet,
    'Gigabit Cat 6 network cable with gold-plated connectors.'],
  ['Tenda', 'Tenda AC10 Dual-Band WiFi Router', 'Networking Devices', 5500, true, false, photo.router,
    'AC1200 dual-band router with four antennas and gigabit ports for fast home WiFi.'],
  ['Xiaomi', 'Xiaomi Casual Laptop Backpack', 'Laptop Bags', 3500, true, false, photo.backpack,
    'Water-resistant everyday backpack with a padded 14" laptop sleeve.'],

  // Smart Devices & Wearables
  ['Apple', 'Apple Watch Series 9 GPS 45mm', 'Smartwatches', 58000, true, false, photo.appleWatch,
    'Always-on Retina display, S9 chip, double-tap gesture and advanced health tracking.'],
  ['Oraimo', 'Oraimo Watch 4 Plus', 'Smartwatches', 4500, true, false, photo.smartwatchBlack,
    '2.01" HD display, Bluetooth calling, heart-rate and SpO2 tracking, IP68 water resistance.'],
]

// Sample "was" prices for the demo's discounted items.
const wasPrice = {
  'Samsung Galaxy S23 Ultra 256GB': 149000,
  'Tecno Camon 20 Pro 256GB': 31999,
  'Infinix Hot 40i 128GB': 15999,
  'Xiaomi Redmi Note 13 Pro 256GB': 37999,
  'Oppo A78 128GB': 29999,
  'Samsung Galaxy Tab A9 64GB': 23500,
  'Oraimo 20W PD Fast Charger': 1800,
  'Amaya 10000mAh Slim Power Bank': 2200,
  'Oraimo FreePods 4 Earbuds': 4500,
  'Samsung Galaxy Buds FE': 11000,
  'JBL Flip 6 Portable Speaker': 18000,
  'Logitech G305 Wireless Gaming Mouse': 5900,
}

// Sample extra details for a few products, to show the gallery, colours, specs and
// formatted description. Everything else uses the short description above.
const details = {
  'Apple MacBook Air M2 13" 256GB': {
    gallery: [photo.macbookDark, photo.keyboard],
    colors: ['Midnight', 'Starlight', 'Space Grey', 'Silver'],
    keyFeatures: ['Chip: Apple M2 for fast everyday work', 'Display: 13.6" Liquid Retina', 'Battery: Up to 18 hours', 'Silent, fan-less design'],
    inTheBox: ['MacBook Air', '30W USB-C power adapter', 'USB-C to MagSafe 3 cable'],
    material: 'Recycled aluminium',
    warranty: ['Manufacturer warranty', '12 months'],
    description:
      'Strikingly thin and fast, so you can work, play or create anywhere.\n\n' +
      '## Key features\n' +
      '- **Apple M2 chip** for smooth everyday work and light editing\n' +
      '- 13.6" Liquid Retina display with 500 nits brightness\n' +
      '- Up to **18 hours** of battery life\n' +
      '- Silent, fan-less design and a 1080p FaceTime HD camera',
    specs: [
      ['Chip', 'Apple M2, 8-core CPU, 8-core GPU'],
      ['Memory', '8GB unified memory'],
      ['Storage', '256GB SSD'],
      ['Display', '13.6" Liquid Retina, 2560 × 1664'],
      ['Battery', 'Up to 18 hours'],
      ['Ports', '2 × Thunderbolt / USB 4, MagSafe 3, headphone jack'],
      ['Weight', '1.24 kg'],
    ],
  },
  'Apple iPhone 15 Pro Max': {
    colors: ['Natural Titanium', 'Blue Titanium', 'White Titanium', 'Black Titanium'],
    specs: [
      ['Display', '6.7" Super Retina XDR, 120Hz'],
      ['Chip', 'A17 Pro'],
      ['Storage', '256GB, 512GB or 1TB'],
      ['Camera', '48MP main, 12MP ultra wide, 12MP 5× telephoto'],
      ['Connector', 'USB-C (USB 3)'],
    ],
  },
  'JBL Flip 6 Portable Speaker': {
    colors: ['Black', 'Blue', 'Red', 'Teal'],
    keyFeatures: ['Waterproof: IP67, pool and beach ready', 'Battery: Up to 12 hours of play', 'Bold JBL Original Pro Sound'],
    specs: [
      ['Battery', 'Up to 12 hours'],
      ['Water resistance', 'IP67 (waterproof and dustproof)'],
      ['Connectivity', 'Bluetooth 5.1'],
      ['Charging', 'USB-C'],
    ],
  },
  'Apple AirPods Pro (2nd Gen)': {
    specs: [
      ['Noise control', 'Active Noise Cancellation, Transparency mode'],
      ['Battery', 'Up to 6 hours (30 hours with case)'],
      ['Case', 'MagSafe, USB-C'],
      ['Water resistance', 'IP54'],
    ],
  },
}

// Stagger created_at one day apart (later entries are newer) so "Newest" sorting has data.
const DAY = 24 * 60 * 60 * 1000

// The brands used by the sample products, as a separate list (like the brands table).
export const mockBrands = [...new Set(rows.map(([brand]) => brand))]
  .sort((a, b) => a.localeCompare(b))
  .map((name) => ({ id: brandId(name), name, slug: slugify(name) }))

// Starter colours (like the colors table) plus any colour the sample products use.
const starterColors = ['Black', 'White', 'Silver', 'Grey', 'Space Grey', 'Gold', 'Rose Gold', 'Blue', 'Navy', 'Green',
  'Red', 'Pink', 'Purple', 'Yellow', 'Orange', 'Brown', 'Teal', 'Midnight', 'Starlight', 'Titanium']
export const mockColors = [...new Set([...starterColors, ...Object.values(details).flatMap((d) => d.colors ?? [])])]
  .sort((a, b) => a.localeCompare(b))
  .map((name) => ({ id: colorId(name), name, slug: slugify(name) }))

export const mockVariations = ['Capacity', 'Length', 'Power', 'Size', 'Storage'].map((name) => ({ id: `variation-${slugify(name)}`, name, slug: slugify(name) }))

// Two products sold in several sizes, for trying variations: [name, price, was price, in stock].
// The first is the cheapest, so its price matches the product's own price above.
const sizes = {
  'Apple iPhone 15 Pro Max': ['storage', [['256GB', 185000, null, true], ['512GB', 215000, 229000, true], ['1TB', 245000, null, false]]],
  'Xiaomi Fast Charge Power Bank': ['capacity', [['10000mAh', 2200, null, true], ['20000mAh', 3200, 3800, true]]],
}

export const mockProducts = rows.map(([brand, name, subcategory, price, inStock, is_featured, imageId, description], i) => ({
  id: `prod-${i + 1}`,
  brand_id: brandId(brand),
  name,
  slug: slugify(name),
  description: details[name]?.description ?? description,
  price,
  compare_at_price: wasPrice[name] ?? null,
  variation_id: sizes[name] ? `variation-${sizes[name][0]}` : null,
  options: (sizes[name]?.[1] ?? []).map(([option, optionPrice, was, is_available]) => ({ name: option, price: optionPrice, compare_at_price: was, is_available })),
  category_id: cat(subcategory),
  image_url: img(imageId),
  image_path: null,
  video_url: null,
  gallery: (details[name]?.gallery ?? []).map((id) => ({ url: img(id), path: null })),
  specs: (details[name]?.specs ?? []).map(([label, value]) => ({ label, value })),
  color_ids: (details[name]?.colors ?? []).map(colorId),
  key_features: details[name]?.keyFeatures ?? [],
  in_the_box: details[name]?.inTheBox ?? [],
  material: details[name]?.material ?? null,
  warranty_type: details[name]?.warranty?.[0] ?? null,
  warranty_period: details[name]?.warranty?.[1] ?? null,
  is_available: inStock,
  is_featured,
  status: 'active',
  created_at: new Date(Date.UTC(2026, 8, 1) + i * DAY).toISOString(),
}))

// Demo team for trying both roles without Supabase. Passwords are stored in plain text
// here only because this is local demo data; real accounts live in Supabase.
export const mockTeam = [
  { id: 'demo-admin', username: 'admin', password: 'admin1234', full_name: 'Moku Grits', role: 'admin', is_active: true, created_at: '2026-09-01T08:00:00.000Z' },
  { id: 'demo-staff', username: 'staff', password: 'staff1234', full_name: 'Demo Staff', role: 'staff', is_active: true, created_at: '2026-10-01T08:00:00.000Z' },
]
