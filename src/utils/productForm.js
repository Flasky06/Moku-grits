import { isValidVideoUrl } from '@/utils/video'

// Form <-> product conversion and validation for the admin product editor.
// Kept out of the page component so the rules are easy to find and test.

export const MAX_GALLERY_PHOTOS = 7 // plus the main photo = 8 in total
export const MAX_KEY_FEATURES = 12
export const MAX_BOX_ITEMS = 15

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
  position: '', // shop order; empty for a new product, which goes to the top
  image_url: null,
  image_path: null,
  image_color_id: '', // which of the product's colours the main photo shows ('' = any)
  gallery: [], // [{ url, path, color_id? }]
  specs: [], // [{ label, value }]
  color_ids: [], // ids from the colours list, in the order picked
  key_features: [''], // one box per feature in the form; blanks dropped on save
  in_the_box: [''], // same, one box per item
  material: '',
  warranty_type: '',
  warranty_period: '',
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
    image_color_id: p.image_color_id ?? '',
    position: p.position == null ? '' : String(p.position),
    gallery: p.gallery ?? [],
    specs: (p.specs ?? []).map((s) => ({ label: s.label ?? '', value: s.value ?? '' })),
    color_ids: p.color_ids ?? [],
    key_features: p.key_features?.length ? [...p.key_features] : [''],
    in_the_box: p.in_the_box?.length ? [...p.in_the_box] : [''],
    material: p.material ?? '',
    warranty_type: p.warranty_type ?? '',
    warranty_period: p.warranty_period ?? '',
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
  if (form.position !== '' && !(Number.isInteger(Number(form.position)) && Number(form.position) >= 1)) {
    errors.position = 'Use a whole number from 1 up.'
  }
  if (form.price === '' || !Number.isFinite(price) || price < 0) errors.price = 'Enter a valid price.'
  if (compare !== null && (!Number.isFinite(compare) || compare <= price)) {
    errors.compare_at_price = 'Must be higher than the price, or leave empty.'
  }
  if (cleanList(form.key_features).length > MAX_KEY_FEATURES) {
    errors.key_features = `Keep it to ${MAX_KEY_FEATURES} key features or fewer.`
  }
  if (cleanList(form.in_the_box).length > MAX_BOX_ITEMS) {
    errors.in_the_box = `Keep it to ${MAX_BOX_ITEMS} items or fewer.`
  }
  if (form.specs.some((s) => !s.label.trim() !== !s.value.trim())) {
    errors.specs = 'Each specification needs both a name and a value (or clear both).'
  }

  return errors
}

// Trim each item, strip pasted bullet marks and drop empty ones.
export function cleanList(list) {
  return list.map((f) => f.replace(/^\s*[-*•]\s*/, '').trim()).filter(Boolean)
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
    // Only sent when set, so a new product lands at the top.
    ...(form.position !== '' && { position: Number(form.position) }),
    image_url: form.image_url,
    image_path: form.image_path,
    // A photo's colour only counts while the product still has that colour.
    image_color_id: form.image_url && form.color_ids.includes(form.image_color_id) ? form.image_color_id : null,
    gallery: form.gallery.map(({ url, path, color_id }) =>
      form.color_ids.includes(color_id) ? { url, path, color_id } : { url, path },
    ),
    specs: form.specs
      .map((s) => ({ label: s.label.trim(), value: s.value.trim() }))
      .filter((s) => s.label && s.value),
    color_ids: form.color_ids,
    key_features: cleanList(form.key_features),
    in_the_box: cleanList(form.in_the_box),
    material: form.material.trim() || null,
    warranty_type: form.warranty_type.trim() || null,
    warranty_period: form.warranty_period.trim() || null,
  }
}
