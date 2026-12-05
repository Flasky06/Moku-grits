import { isValidVideoUrl } from '@/utils/video'

// Form <-> product conversion and validation for the admin product editor.
// Kept out of the page component so the rules are easy to find and test.

export const MAX_GALLERY_PHOTOS = 7 // plus the main photo = 8 in total
export const MAX_KEY_FEATURES = 6

export const emptyProductForm = {
  name: '',
  slug: '',
  brand_id: '',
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
  color_ids: [], // ids from the colours list, in the order picked
  key_features: '', // one per line in the form; a list in the database
}

export function productToForm(p) {
  return {
    ...emptyProductForm,
    ...p,
    brand_id: p.brand_id ?? '',
    description: p.description ?? '',
    video_url: p.video_url ?? '',
    category_id: p.category_id ?? '',
    price: String(p.price ?? ''),
    compare_at_price: p.compare_at_price == null ? '' : String(p.compare_at_price),
    gallery: p.gallery ?? [],
    specs: (p.specs ?? []).map((s) => ({ label: s.label ?? '', value: s.value ?? '' })),
    color_ids: p.color_ids ?? [],
    key_features: (p.key_features ?? []).join('\n'),
  }
}

export function validateProductForm(form) {
  const errors = {}
  const price = Number(form.price)
  const compare = form.compare_at_price === '' ? null : Number(form.compare_at_price)

  if (!form.name.trim()) errors.name = 'Name is required.'
  if (!form.brand_id) errors.brand_id = 'Choose a brand.'
  if (form.video_url.trim() && !isValidVideoUrl(form.video_url.trim())) {
    errors.video_url = 'Paste the full link, starting with https://'
  }
  if (form.price === '' || !Number.isFinite(price) || price < 0) errors.price = 'Enter a valid price.'
  if (compare !== null && (!Number.isFinite(compare) || compare <= price)) {
    errors.compare_at_price = 'Must be higher than the price, or leave empty.'
  }
  if (featureLines(form.key_features).length > MAX_KEY_FEATURES) {
    errors.key_features = `Keep it to ${MAX_KEY_FEATURES} key features or fewer.`
  }
  if (form.specs.some((s) => !s.label.trim() !== !s.value.trim())) {
    errors.specs = 'Each specification needs both a name and a value (or clear both).'
  }

  return errors
}

// One key feature per line; blank lines and leading bullet marks are dropped.
export function featureLines(text) {
  return text
    .split(/\r?\n/)
    .map((line) => line.replace(/^\s*[-*•]\s*/, '').trim())
    .filter(Boolean)
}

export function formToProduct(form) {
  return {
    name: form.name.trim(),
    slug: form.slug.trim() || form.name.trim(),
    brand_id: form.brand_id,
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
    color_ids: form.color_ids,
    key_features: featureLines(form.key_features),
  }
}
