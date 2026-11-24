import { isValidVideoUrl } from '@/utils/video'

// Form <-> product conversion and validation for the admin product editor.
// Kept out of the page component so the rules are easy to find and test.

export const MAX_GALLERY_PHOTOS = 7 // plus the main photo = 8 in total

export const emptyProductForm = {
  name: '',
  slug: '',
  brand: '',
  description: '',
  video_url: '',
  category_id: '',
  price: '',
  compare_at_price: '',
  status: 'draft',
  is_available: true,
  is_featured: false,
  image_url: null,
  image_path: null,
  gallery: [], // [{ url, path }]
  specs: [], // [{ label, value }]
  colors: [], // ['Black', 'Blue']
}

export function productToForm(p) {
  return {
    ...emptyProductForm,
    ...p,
    brand: p.brand ?? '',
    description: p.description ?? '',
    video_url: p.video_url ?? '',
    category_id: p.category_id ?? '',
    price: String(p.price ?? ''),
    compare_at_price: p.compare_at_price == null ? '' : String(p.compare_at_price),
    gallery: p.gallery ?? [],
    specs: (p.specs ?? []).map((s) => ({ label: s.label ?? '', value: s.value ?? '' })),
    colors: p.colors ?? [],
  }
}

export function validateProductForm(form) {
  const errors = {}
  const price = Number(form.price)
  const compare = form.compare_at_price === '' ? null : Number(form.compare_at_price)

  if (!form.name.trim()) errors.name = 'Name is required.'
  if (!form.brand.trim()) errors.brand = 'Brand is required.'
  if (form.video_url.trim() && !isValidVideoUrl(form.video_url.trim())) {
    errors.video_url = 'Paste the full link, starting with https://'
  }
  if (form.price === '' || !Number.isFinite(price) || price < 0) errors.price = 'Enter a valid price.'
  if (compare !== null && (!Number.isFinite(compare) || compare <= price)) {
    errors.compare_at_price = 'Must be higher than the price, or leave empty.'
  }
  if (form.specs.some((s) => !s.label.trim() !== !s.value.trim())) {
    errors.specs = 'Each specification needs both a name and a value (or clear both).'
  }

  return errors
}

// Trims, drops blanks and removes duplicate colours (case-insensitive, keeps the first spelling).
export function cleanColors(colors) {
  const seen = new Set()
  return colors
    .map((c) => c.trim())
    .filter((c) => c && !seen.has(c.toLowerCase()) && seen.add(c.toLowerCase()))
}

export function formToProduct(form) {
  return {
    name: form.name.trim(),
    slug: form.slug.trim() || form.name.trim(),
    brand: form.brand.trim(),
    description: form.description.trim() || null,
    video_url: form.video_url.trim() || null,
    category_id: form.category_id || null,
    price: Number(form.price),
    compare_at_price: form.compare_at_price === '' ? null : Number(form.compare_at_price),
    status: form.status,
    is_available: form.is_available,
    is_featured: form.is_featured,
    image_url: form.image_url,
    image_path: form.image_path,
    gallery: form.gallery,
    specs: form.specs
      .map((s) => ({ label: s.label.trim(), value: s.value.trim() }))
      .filter((s) => s.label && s.value),
    colors: cleanColors(form.colors),
  }
}
