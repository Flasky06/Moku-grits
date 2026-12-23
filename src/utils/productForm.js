import { tidyName } from '@/utils/names'
import { MAX_OPTIONS, mainOption } from '@/utils/options'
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
  variation_id: '',
  options: [], // [{ name, price, compare_at_price, is_available }], prices as typed
  had_options: false, // so removing them all is saved too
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
    variation_id: p.variation_id ?? '',
    options: (p.options ?? []).map((o) => ({
      name: o.name,
      price: String(o.price),
      compare_at_price: o.compare_at_price == null ? '' : String(o.compare_at_price),
      is_available: o.is_available,
    })),
    had_options: Boolean(p.options?.length),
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

export const emptyOption = { name: '', price: '', compare_at_price: '', is_available: true }

// One message for the first problem, or '' when the options are fine.
function optionsProblem({ options, variation_id }) {
  if (!variation_id) return 'Choose what the options are, e.g. Storage.'
  if (options.length < 2) return 'Add at least two options, or remove them.'
  if (options.length > MAX_OPTIONS) return `Keep it to ${MAX_OPTIONS} options or fewer.`
  const seen = new Set()
  for (const [i, o] of options.entries()) {
    const name = tidyName(o.name)
    if (!name) return `Option ${i + 1} needs a name.`
    if (seen.has(name.toLowerCase())) return `“${name}” is there twice.`
    seen.add(name.toLowerCase())
    if (!(Number(o.price) > 0)) return `Enter a price for ${name}.`
    if (o.compare_at_price !== '' && !(Number(o.compare_at_price) > Number(o.price))) return `The was price of ${name} must be higher than its price, or empty.`
  }
  return ''
}

const cleanOptions = (options) =>
  options.map((o) => ({
    name: tidyName(o.name),
    price: Number(o.price),
    compare_at_price: o.compare_at_price === '' ? null : Number(o.compare_at_price),
    is_available: o.is_available,
  }))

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
  if (form.options.length) {
    const problem = optionsProblem(form)
    if (problem) errors.options = problem
  } else if (form.price === '' || !Number.isFinite(price) || price < 0) errors.price = 'Enter a valid price.'
  if (!form.options.length && compare !== null && (!Number.isFinite(compare) || compare <= price)) {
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
  const options = cleanOptions(form.options)
  const main = mainOption(options)
  return {
    name: form.name.trim(),
    slug: form.slug.trim() || form.name.trim(),
    brand_id: form.brand_id,
    description: form.description.trim() || null,
    video_url: form.video_url.trim() || null,
    category_id: form.category_id || null,
    // With options, the product's own price is that of the cheapest one in stock.
    price: main ? main.price : Number(form.price),
    compare_at_price: main ? main.compare_at_price : form.compare_at_price === '' ? null : Number(form.compare_at_price),
    ...((main || form.had_options) && { options, variation_id: main ? form.variation_id : null }),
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
