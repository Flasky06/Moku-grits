import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Bold, Check, Eye, Heading, List, PackageX, Pencil, Trash2 } from 'lucide-react'
import Button from '@/components/admin/Button'
import { Field, PrefixInput, Select, TextInput, Toggle } from '@/components/admin/FormControls'
import OptionsEditor from '@/components/admin/OptionsEditor'
import ImageUploader, { GalleryUploader, PhotoColourSelect } from '@/components/admin/ImageUploader'
import FormattedText from '@/components/product/FormattedText'
import Spinner from '@/components/admin/Spinner'
import CategoryOptions from '@/components/ui/CategoryOptions'
import EmptyState from '@/components/ui/EmptyState'
import { env } from '@/config/env'
import { useAuth } from '@/context/AuthContext'
import { categoryHint } from '@/utils/categories'
import { useBrands, useCategories, useColors, useProductById, useVariations } from '@/hooks/useCatalogue'
import { createProduct, updateProduct } from '@/services/productService'
import { deleteProductImage } from '@/services/storageService'
import { MAX_BOX_ITEMS, MAX_GALLERY_PHOTOS, MAX_KEY_FEATURES, emptyOption, emptyProductForm, formToProduct, productToForm, validateProductForm } from '@/utils/productForm'
import { slugify } from '@/utils/slug'
import { parseVideo } from '@/utils/video'

function videoHint(value) {
  if (!value.trim()) return 'A clip showing the item in use.'
  const video = parseVideo(value.trim())
  if (!video) return null
  if (video.embedUrl) return `${video.label} video — customers can watch it on the product page.`
  return `${video.label} link — customers will open it on ${video.platform === 'other' ? 'that site' : video.label}.`
}

// Description editor: a toolbar formats the selected text (bold, heading, bullets) with the
// same light syntax the product page renders, so no raw HTML is ever stored.
function DescriptionField({ value, onChange }) {
  const [preview, setPreview] = useState(false)
  const ref = useRef(null)

  // Replace the selection (or the whole selected lines) and keep the cursor in place.
  function apply(format) {
    const el = ref.current
    if (!el) return
    let { selectionStart: from, selectionEnd: to } = el

    let insert
    if (format === 'bold') {
      const text = value.slice(from, to) || 'bold text'
      insert = `**${text}**`
    } else {
      // Line formats work on every line the selection touches.
      from = value.lastIndexOf('\n', from - 1) + 1
      const lineEnd = value.indexOf('\n', to)
      to = lineEnd === -1 ? value.length : lineEnd
      const lines = value.slice(from, to).split('\n')
      const mark = format === 'heading' ? '## ' : '- '
      const allMarked = lines.every((l) => l.startsWith(mark))
      insert = lines.map((l) => (allMarked ? l.slice(mark.length) : mark + l.replace(/^(## |- )/, ''))).join('\n')
    }

    onChange(value.slice(0, from) + insert + value.slice(to))
    requestAnimationFrame(() => {
      el.focus()
      el.setSelectionRange(from, from + insert.length)
    })
  }

  // Enter on a bullet line starts the next bullet; Enter on an empty bullet ends the list.
  function handleKeyDown(e) {
    if (e.key !== 'Enter' || e.shiftKey || e.nativeEvent.isComposing) return
    const el = e.currentTarget
    const { selectionStart: at, selectionEnd } = el
    if (at !== selectionEnd) return
    const lineStart = value.lastIndexOf('\n', at - 1) + 1
    const line = value.slice(lineStart, at)
    const bullet = line.match(/^\s*([-*•])\s+/)
    if (!bullet) return

    e.preventDefault()
    if (!line.slice(bullet[0].length).trim()) {
      // Empty bullet: remove its marker and leave the list.
      onChange(value.slice(0, lineStart) + value.slice(at))
      requestAnimationFrame(() => el.setSelectionRange(lineStart, lineStart))
      return
    }
    const insert = '\n- '
    onChange(value.slice(0, at) + insert + value.slice(at))
    requestAnimationFrame(() => el.setSelectionRange(at + insert.length, at + insert.length))
  }

  const tools = [
    { format: 'bold', icon: Bold, label: 'Bold' },
    { format: 'heading', icon: Heading, label: 'Heading' },
    { format: 'list', icon: List, label: 'Bullet list' },
  ]

  return (
    <div>
      <label htmlFor="description" className="mb-1 block text-[13px] font-medium text-ink-muted">
        Description
      </label>
      <div className="overflow-hidden rounded-lg border border-border-strong focus-within:border-brand focus-within:ring-2 focus-within:ring-brand/15">
        <div className="flex items-center gap-0.5 border-b border-border bg-surface-muted px-1.5 py-1">
          {tools.map(({ format, icon: Icon, label }) => (
            <button
              key={format}
              type="button"
              onClick={() => apply(format)}
              disabled={preview}
              title={label}
              aria-label={label}
              className="flex size-8 items-center justify-center rounded-md text-ink-muted hover:bg-surface-raised hover:text-ink disabled:opacity-40"
            >
              <Icon className="size-4" />
            </button>
          ))}
          <button
            type="button"
            onClick={() => setPreview((p) => !p)}
            className="ml-auto flex h-8 items-center gap-1.5 rounded-md px-2.5 text-xs font-semibold text-brand hover:bg-surface-raised"
          >
            {preview ? <Pencil className="size-3.5" /> : <Eye className="size-3.5" />}
            {preview ? 'Edit' : 'Preview'}
          </button>
        </div>
        {preview ? (
          <div className="min-h-32 bg-surface p-3 text-sm">
            {value.trim() ? <FormattedText text={value} /> : <p className="text-ink-subtle">Nothing to preview yet.</p>}
          </div>
        ) : (
          <textarea
            ref={ref}
            id="description"
            rows={6}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="What it is, who it’s for and what’s in the box. Select text and use the buttons above to format it."
            className="block min-h-32 w-full resize-y bg-surface px-3 py-2 text-sm text-ink placeholder:text-ink-subtle focus:outline-none"
          />
        )}
      </div>
    </div>
  )
}

// Label + value rows, e.g. "Battery" / "50 hours". Empty rows are dropped on save.
function SpecsEditor({ specs, onChange, error }) {
  const update = (i, key, val) => onChange(specs.map((s, j) => (j === i ? { ...s, [key]: val } : s)))

  return (
    <div className="space-y-2">
      {specs.length === 0 && <p className="text-xs text-ink-subtle">Facts buyers compare: battery, storage, screen size, connectivity, weight…</p>}
      {specs.map((spec, i) => (
        <div key={i} className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)_auto] items-center gap-2">
          <TextInput value={spec.label} onChange={(e) => update(i, 'label', e.target.value)} placeholder="e.g. Battery" aria-label={`Specification ${i + 1} name`} />
          <TextInput value={spec.value} onChange={(e) => update(i, 'value', e.target.value)} placeholder="e.g. Up to 50 hours" aria-label={`Specification ${i + 1} value`} />
          <button
            type="button"
            onClick={() => onChange(specs.filter((_, j) => j !== i))}
            aria-label={`Remove specification ${i + 1}`}
            className="flex size-9 shrink-0 items-center justify-center rounded-lg text-ink-muted hover:bg-surface-raised hover:text-danger"
          >
            <Trash2 className="size-4" />
          </button>
        </div>
      ))}
      {error && <p className="text-xs text-danger">{error}</p>}
      <Button variant="secondary" size="sm" onClick={() => onChange([...specs, { label: '', value: '' }])}>
        Add specification
      </Button>
    </div>
  )
}

// One box per item (key features, what's in the box). Enter adds the next box, Backspace
// in an empty box removes it, and pasting several lines splits them into separate boxes.
function ListEditor({ items: features, onChange, error, max, noun, placeholder }) {
  const inputs = useRef([])
  const focusIndex = useRef(null)
  const full = features.length >= max

  useEffect(() => {
    if (focusIndex.current == null) return
    inputs.current[focusIndex.current]?.focus()
    focusIndex.current = null
  }, [features])

  const replace = (i, removeCount, ...items) => {
    const next = [...features]
    next.splice(i, removeCount, ...items)
    onChange(next.length ? next : [''])
  }

  const handleKeyDown = (e, i) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      if (full) return
      focusIndex.current = i + 1
      replace(i + 1, 0, '')
    } else if (e.key === 'Backspace' && features[i] === '' && features.length > 1) {
      e.preventDefault()
      focusIndex.current = Math.max(0, i - 1)
      replace(i, 1)
    }
  }

  const handlePaste = (e, i) => {
    const lines = e.clipboardData.getData('text').split(/\r?\n/).map((l) => l.replace(/^\s*[-*•]\s*/, '').trim()).filter(Boolean)
    if (lines.length < 2) return
    e.preventDefault()
    const room = max - features.length + 1
    const added = lines.slice(0, Math.max(1, room))
    focusIndex.current = i + added.length - 1
    replace(i, 1, ...added)
  }

  const filled = features.filter((f) => f.trim()).length

  return (
    <div className="space-y-2">
      {features.map((feature, i) => (
        <div key={i} className="flex items-center gap-2">
          <TextInput
            ref={(el) => (inputs.current[i] = el)}
            value={feature}
            onChange={(e) => replace(i, 1, e.target.value)}
            onKeyDown={(e) => handleKeyDown(e, i)}
            onPaste={(e) => handlePaste(e, i)}
            placeholder={i === 0 ? placeholder : `Another ${noun}`}
            aria-label={`${noun} ${i + 1}`}
          />
          <button
            type="button"
            onClick={() => replace(i, 1)}
            aria-label={`Remove ${noun} ${i + 1}`}
            className="flex size-9 shrink-0 items-center justify-center rounded-lg text-ink-muted hover:bg-surface-raised hover:text-danger"
          >
            <Trash2 className="size-4" />
          </button>
        </div>
      ))}
      {error && <p className="text-xs text-danger">{error}</p>}
      <div className="flex items-center justify-between gap-3">
        <Button
          variant="secondary"
          size="sm"
          disabled={full}
          onClick={() => {
            focusIndex.current = features.length
            onChange([...features, ''])
          }}
        >
          Add {noun}
        </Button>
        <span className={`text-xs ${full ? 'font-medium text-ink' : 'text-ink-subtle'}`}>
          {filled} of {max}
        </span>
      </div>
    </div>
  )
}

// Tick the colours this product comes in (from Admin → Colours), in the order picked.
function ColorPicker({ colors, selected, onChange, isAdmin }) {
  const toggle = (id) => onChange(selected.includes(id) ? selected.filter((c) => c !== id) : [...selected, id])

  return (
    <div>
      {colors.length === 0 ? (
        <p className="text-xs text-ink-subtle">No colours yet.</p>
      ) : (
        <div className="flex flex-wrap gap-1.5">
          {colors.map((c) => {
            const on = selected.includes(c.id)
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => toggle(c.id)}
                aria-pressed={on}
                className={`inline-flex h-8 items-center gap-1 rounded-full border px-3 text-xs font-medium transition ${
                  on ? 'border-brand bg-brand-soft text-brand' : 'border-border-strong text-ink-muted hover:border-ink-subtle'
                }`}
              >
                {on && <Check className="size-3.5" aria-hidden="true" />}
                {c.name}
              </button>
            )
          })}
        </div>
      )}
      <p className="mt-2 text-xs text-ink-subtle">
        Optional. Tick one or more; customers pick one and it’s added to their WhatsApp order.{' '}
        <Link to="/admin/colors" className="text-brand hover:underline">
          {isAdmin ? 'Add or rename colours' : 'Add a colour'}
        </Link>
      </p>
    </div>
  )
}

function Section({ title, children }) {
  return (
    <section className="rounded-xl border border-border bg-surface p-4 sm:p-5">
      <h2 className="mb-3 font-sans text-[11px] font-semibold tracking-wider text-ink-subtle uppercase">{title}</h2>
      <div className="space-y-3">{children}</div>
    </section>
  )
}

export default function AdminProductFormRoute() {
  const { id } = useParams()
  const isNew = !id || id === 'new'
  const { product, loading } = useProductById(isNew ? null : id)

  if (!isNew && loading) {
    return (
      <div className="flex justify-center py-20">
        <Spinner />
      </div>
    )
  }

  if (!isNew && !product) {
    return (
      <EmptyState
        icon={PackageX}
        title="Product not found"
        description="It may have been deleted."
        action={<Button to="/admin/products">Back to products</Button>}
      />
    )
  }

  // Keyed so the form state resets when switching between products.
  return <ProductForm key={id ?? 'new'} product={isNew ? null : product} />
}

function ProductForm({ product }) {
  const navigate = useNavigate()
  // Back to the same view and page of the list the owner came from.
  const { state } = useLocation()
  const listUrl = `/admin/products${state?.list ? `?${state.list}` : ''}`
  const { categories } = useCategories()
  const { brands } = useBrands()
  const { colors } = useColors()
  const { variations } = useVariations()
  const { role } = useAuth()
  const [form, setForm] = useState(() => (product ? productToForm(product) : emptyProductForm))
  const [slugTouched, setSlugTouched] = useState(Boolean(product))
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState('')
  // Files uploaded in this session that should be cleaned up if replaced before saving.
  const [uploadedPaths, setUploadedPaths] = useState([])

  const set = (key) => (value) => setForm((f) => ({ ...f, [key]: value }))
  const bind = (key) => ({ value: form[key], onChange: (e) => set(key)(e.target.value), 'aria-invalid': Boolean(errors[key]) })

  // The product's ticked colours, for the "colour in this photo" pickers.
  const photoColours = form.color_ids.map((id) => colors.find((c) => c.id === id)).filter(Boolean)

  function handleNameChange(e) {
    const name = e.target.value
    setForm((f) => ({ ...f, name, slug: slugTouched ? f.slug : slugify(name) }))
  }

  function handleImageChange({ url, path }) {
    if (path) setUploadedPaths((paths) => [...paths, path])
    setForm((f) => ({ ...f, image_url: url, image_path: path }))
  }

  // The price already typed becomes the first option's, and comes back if options are removed.
  function addOptions() {
    setForm((f) => ({ ...f, options: [{ ...emptyOption, price: f.price, compare_at_price: f.compare_at_price }, { ...emptyOption }] }))
  }

  function removeOptions() {
    setForm((f) => ({ ...f, options: [], price: f.options[0].price, compare_at_price: f.options[0].compare_at_price }))
    setErrors({})
  }

  async function handleSubmit(e) {
    e.preventDefault()
    const nextErrors = validateProductForm(form)
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length) return

    setSaving(true)
    setSaveError('')
    try {
      const values = formToProduct(form)
      if (product) await updateProduct(product.id, values)
      else await createProduct(values)

      // Remove files that are no longer referenced: replaced or removed photos and abandoned uploads.
      const kept = new Set([form.image_path, ...form.gallery.map((g) => g.path)].filter(Boolean))
      const earlier = [product?.image_path, ...(product?.gallery ?? []).map((g) => g.path)]
      const unused = [...earlier, ...uploadedPaths].filter((p) => p && !kept.has(p))
      await Promise.all([...new Set(unused)].map(deleteProductImage))

      navigate(listUrl)
    } catch (err) {
      setSaveError(err.message || 'Could not save the product.')
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <Link to={listUrl} className="mb-4 inline-flex items-center gap-1.5 text-sm text-ink-muted hover:text-ink">
        <ArrowLeft className="size-4" /> Products
      </Link>

      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-xl font-bold tracking-tight">{product ? 'Edit product' : 'Add product'}</h1>
        <div className="flex gap-2">
          {product?.status === 'active' && (
            <Button variant="secondary" onClick={() => window.open(`/products/${product.slug}`, '_blank')}>
              View
            </Button>
          )}
          <Button type="submit" loading={saving}>
            {product ? 'Save changes' : 'Create product'}
          </Button>
        </div>
      </div>

      {saveError && (
        <p role="alert" className="mb-4 rounded-xl bg-red-50 p-3 text-sm text-danger">
          {saveError}
        </p>
      )}

      <div className="grid gap-4 lg:grid-cols-[1fr_300px]">
        <div className="space-y-4">
          <Section title="Details">
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Name" htmlFor="name" error={errors.name}>
                <TextInput id="name" value={form.name} onChange={handleNameChange} aria-invalid={Boolean(errors.name)} placeholder="e.g. Wireless Headphones" />
              </Field>
              <Field label="Web address" htmlFor="slug" hint={`/products/${form.slug || slugify(form.name) || '…'}`}>
                <TextInput
                  id="slug"
                  value={form.slug}
                  onChange={(e) => {
                    setSlugTouched(true)
                    set('slug')(slugify(e.target.value))
                  }}
                />
              </Field>
            </div>
            <Field
              label="Key features (optional)"
              hint="Shown beside the price. Text before a colon or a spaced dash ( – ) shows in bold. Press Enter for the next one."
            >
              <ListEditor
                items={form.key_features}
                onChange={set('key_features')}
                error={errors.key_features}
                max={MAX_KEY_FEATURES}
                noun="feature"
                placeholder="e.g. Battery: Up to 18 hours"
              />
            </Field>
            <DescriptionField value={form.description} onChange={set('description')} />
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Category" htmlFor="category" hint={categoryHint(categories, form.category_id)}>
                <Select id="category" {...bind('category_id')}>
                  <option value="">Uncategorised</option>
                  <CategoryOptions categories={categories} />
                </Select>
              </Field>
              <Field
                label="Brand"
                htmlFor="brand"
                error={errors.brand_id}
                hint={
                  <Link to="/admin/brands" className="text-brand hover:underline">
                    {role === 'admin' ? 'Add or rename brands' : 'Add a brand'}
                  </Link>
                }
              >
                <Select id="brand" {...bind('brand_id')}>
                  <option value="">Choose a brand</option>
                  {brands.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </Select>
              </Field>
            </div>
          </Section>

          <Section title="Pricing">
            {form.options.length > 0 ? (
              <OptionsEditor
                variations={variations}
                variationId={form.variation_id}
                onVariation={set('variation_id')}
                isAdmin={role === 'admin'}
                options={form.options}
                onChange={set('options')}
                onRemoveAll={removeOptions}
                error={errors.options}
              />
            ) : (
              <>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field label="Price" htmlFor="price" error={errors.price}>
                    <PrefixInput id="price" prefix={env.currency} type="number" inputMode="decimal" min="0" step="any" {...bind('price')} />
                  </Field>
                  <Field label="Was price (optional)" htmlFor="compare" error={errors.compare_at_price} hint="Only for discounts. Shows the old price crossed out.">
                    <PrefixInput id="compare" prefix={env.currency} type="number" inputMode="decimal" min="0" step="any" {...bind('compare_at_price')} />
                  </Field>
                </div>
                <Button variant="secondary" size="sm" onClick={addOptions}>
                  Add options with different prices
                </Button>
                <p className="text-xs text-ink-subtle">For one product sold in several sizes, such as a phone in 128GB and 256GB.</p>
              </>
            )}
          </Section>

          <Section title="Specifications">
            <Field label="Main material (optional)" htmlFor="material">
              <TextInput id="material" placeholder="e.g. Aluminium and ABS plastic" {...bind('material')} />
            </Field>
            <SpecsEditor specs={form.specs} onChange={set('specs')} error={errors.specs} />
          </Section>

          <Section title="What’s in the box">
            <ListEditor
              items={form.in_the_box}
              onChange={set('in_the_box')}
              error={errors.in_the_box}
              max={MAX_BOX_ITEMS}
              noun="item"
              placeholder="e.g. Charging cable"
            />
          </Section>

          <Section title="Warranty">
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Type (optional)" htmlFor="warranty-type">
                <TextInput id="warranty-type" list="warranty-types" placeholder="e.g. Manufacturer warranty" {...bind('warranty_type')} />
                <datalist id="warranty-types">
                  <option value="Manufacturer warranty" />
                  <option value="Shop warranty" />
                  <option value="Replacement warranty" />
                </datalist>
              </Field>
              <Field label="Duration (optional)" htmlFor="warranty-period">
                <TextInput id="warranty-period" list="warranty-periods" placeholder="e.g. 12 months" {...bind('warranty_period')} />
                <datalist id="warranty-periods">
                  <option value="7 days" />
                  <option value="1 month" />
                  <option value="3 months" />
                  <option value="6 months" />
                  <option value="12 months" />
                  <option value="24 months" />
                </datalist>
              </Field>
            </div>
            <p className="text-xs text-ink-subtle">Pick a suggestion or type your own. Leave both empty if there’s no warranty.</p>
          </Section>
        </div>

        <div className="space-y-4">
          <Section title="Status">
            <Field label="Visibility" htmlFor="status" hint={form.status === 'active' ? 'Shown in the shop.' : 'Hidden from customers.'}>
              <Select id="status" {...bind('status')}>
                <option value="active">Active</option>
                <option value="draft">Draft</option>
              </Select>
            </Field>
            <Toggle id="available" checked={form.is_available} onChange={set('is_available')} label="In stock" description="Off shows “Out of stock”." />
            <Toggle id="featured" checked={form.is_featured} onChange={set('is_featured')} label="Featured" description="Shown when customers filter by Featured." />
            {product ? (
              <Field
                label="Position in shop"
                htmlFor="position"
                error={errors.position}
                hint="1 shows first. Other products move to make room. To drag products into order, use Products → Arrange."
              >
                <TextInput id="position" type="number" inputMode="numeric" min="1" step="1" className="w-28" {...bind('position')} />
              </Field>
            ) : (
              <p className="text-xs text-ink-subtle">New products appear first in the shop (position 1). Change the position after saving.</p>
            )}
          </Section>

          <Section title="Colours">
            <ColorPicker colors={colors} selected={form.color_ids} onChange={set('color_ids')} isAdmin={role === 'admin'} />
          </Section>

          <Section title="Media">
            <div>
              <ImageUploader url={form.image_url} onChange={handleImageChange} />
              {form.image_url && (
                <PhotoColourSelect
                  value={form.image_color_id}
                  onChange={set('image_color_id')}
                  options={photoColours}
                  label="Colour in the main photo"
                />
              )}
            </div>
            <Field label={`More photos (optional, up to ${MAX_GALLERY_PHOTOS})`}>
              <GalleryUploader
                photos={form.gallery}
                onChange={set('gallery')}
                onUploaded={(path) => setUploadedPaths((paths) => [...paths, path])}
                max={MAX_GALLERY_PHOTOS}
                colorOptions={photoColours}
              />
            </Field>
            {photoColours.length >= 2 && (
              <p className="text-xs text-ink-subtle">
                Set the colour each photo shows. When a customer picks a colour, its photos come first and photos of other colours are hidden. “Any colour” photos always show.
              </p>
            )}
            <Field label="Video link (optional)" htmlFor="video" error={errors.video_url} hint={videoHint(form.video_url)}>
              <TextInput id="video" type="url" inputMode="url" placeholder="TikTok, YouTube, Instagram…" {...bind('video_url')} />
            </Field>
          </Section>
        </div>
      </div>

      {/* Phones and tablets: the Save button stays at the bottom of the screen. */}
      <div className="sticky bottom-0 z-20 -mx-4 mt-4 border-t border-border bg-surface/95 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6 lg:hidden">
        <Button type="submit" loading={saving} className="w-full">
          {product ? 'Save changes' : 'Create product'}
        </Button>
      </div>
    </form>
  )
}
