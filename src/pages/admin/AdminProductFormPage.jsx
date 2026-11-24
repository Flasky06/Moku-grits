import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, ExternalLink, PackageX, Plus, Trash2, X } from 'lucide-react'
import Button from '@/components/admin/Button'
import { Field, PrefixInput, Select, TextArea, TextInput, Toggle } from '@/components/admin/FormControls'
import ImageUploader, { GalleryUploader } from '@/components/admin/ImageUploader'
import FormattedText from '@/components/product/FormattedText'
import Spinner from '@/components/admin/Spinner'
import CategoryOptions from '@/components/ui/CategoryOptions'
import EmptyState from '@/components/ui/EmptyState'
import { env } from '@/config/env'
import { useAllProducts, useCategories, useProductById } from '@/hooks/useCatalogue'
import { brandList } from '@/utils/catalogue'
import { createProduct, updateProduct } from '@/services/productService'
import { deleteProductImage } from '@/services/storageService'
import { MAX_GALLERY_PHOTOS, cleanColors, emptyProductForm, formToProduct, productToForm, validateProductForm } from '@/utils/productForm'
import { slugify } from '@/utils/slug'
import { parseVideo } from '@/utils/video'

function videoHint(value) {
  if (!value.trim()) return 'A clip showing the item in use.'
  const video = parseVideo(value.trim())
  if (!video) return null
  if (video.embedUrl) return `${video.label} video — customers can watch it on the product page.`
  return `${video.label} link — customers will open it on ${video.platform === 'other' ? 'that site' : video.label}.`
}

// Description with light formatting and a preview of how customers will see it.
function DescriptionField({ value, onChange }) {
  const [preview, setPreview] = useState(false)

  return (
    <div>
      <div className="mb-1 flex items-center justify-between">
        <label htmlFor="description" className="text-[13px] font-medium text-ink-muted">
          Description
        </label>
        <button type="button" onClick={() => setPreview((p) => !p)} className="text-xs font-semibold text-brand hover:underline">
          {preview ? 'Edit' : 'Preview'}
        </button>
      </div>
      {preview ? (
        <div className="min-h-20 rounded-lg border border-border bg-surface-muted p-3 text-sm">
          {value.trim() ? <FormattedText text={value} /> : <p className="text-ink-subtle">Nothing to preview yet.</p>}
        </div>
      ) : (
        <TextArea
          id="description"
          rows={5}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={'What it is and who it’s for.\n\n## Key features\n- Up to 50 hours of battery\n- **Noise cancelling** for calm commutes'}
        />
      )}
      <p className="mt-1 text-xs text-ink-subtle">
        Optional formatting: <code>## Heading</code>, <code>- bullet point</code>, <code>**bold**</code>. Put key features as bullets.
      </p>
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
      <Button variant="secondary" size="sm" icon={Plus} onClick={() => onChange([...specs, { label: '', value: '' }])}>
        Add specification
      </Button>
    </div>
  )
}

// Colour chips: type a colour and press Enter (or comma) to add it.
function ColorsInput({ colors, onChange }) {
  const [draft, setDraft] = useState('')

  function add() {
    const next = cleanColors([...colors, ...draft.split(',')])
    onChange(next)
    setDraft('')
  }

  return (
    <div>
      {colors.length > 0 && (
        <ul className="mb-2 flex flex-wrap gap-1.5">
          {colors.map((color) => (
            <li key={color} className="inline-flex items-center gap-1 rounded-full bg-surface-raised py-1 pr-1 pl-3 text-xs font-medium">
              {color}
              <button
                type="button"
                onClick={() => onChange(colors.filter((c) => c !== color))}
                aria-label={`Remove ${color}`}
                className="flex size-5 items-center justify-center rounded-full hover:bg-border-strong"
              >
                <X className="size-3" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <TextInput
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ',') {
            e.preventDefault()
            add()
          }
        }}
        onBlur={() => draft.trim() && add()}
        placeholder="Type a colour, press Enter"
        aria-label="Add a colour"
      />
      <p className="mt-1 text-xs text-ink-subtle">Optional. Customers pick one and it’s added to their WhatsApp order.</p>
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
  const { categories } = useCategories()
  const { products: allProducts } = useAllProducts()
  const brands = brandList(allProducts)
  const [form, setForm] = useState(() => (product ? productToForm(product) : emptyProductForm))
  const [slugTouched, setSlugTouched] = useState(Boolean(product))
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState('')
  // Files uploaded in this session that should be cleaned up if replaced before saving.
  const [uploadedPaths, setUploadedPaths] = useState([])

  const set = (key) => (value) => setForm((f) => ({ ...f, [key]: value }))
  const bind = (key) => ({ value: form[key], onChange: (e) => set(key)(e.target.value), 'aria-invalid': Boolean(errors[key]) })

  function handleNameChange(e) {
    const name = e.target.value
    setForm((f) => ({ ...f, name, slug: slugTouched ? f.slug : slugify(name) }))
  }

  function handleImageChange({ url, path }) {
    if (path) setUploadedPaths((paths) => [...paths, path])
    setForm((f) => ({ ...f, image_url: url, image_path: path }))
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

      navigate('/admin/products')
    } catch (err) {
      setSaveError(err.message || 'Could not save the product.')
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <Link to="/admin/products" className="mb-4 inline-flex items-center gap-1.5 text-sm text-ink-muted hover:text-ink">
        <ArrowLeft className="size-4" /> Products
      </Link>

      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-xl font-bold tracking-tight">{product ? 'Edit product' : 'Add product'}</h1>
        <div className="flex gap-2">
          {product?.status === 'active' && (
            <Button variant="secondary" icon={ExternalLink} onClick={() => window.open(`/products/${product.slug}`, '_blank')}>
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
            <DescriptionField value={form.description} onChange={set('description')} />
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Category" htmlFor="category">
                <Select id="category" {...bind('category_id')}>
                  <option value="">Uncategorised</option>
                  <CategoryOptions categories={categories} />
                </Select>
              </Field>
              <Field label="Brand" htmlFor="brand" error={errors.brand}>
                <TextInput id="brand" list="brand-options" autoComplete="off" placeholder="e.g. Samsung" {...bind('brand')} />
                <datalist id="brand-options">
                  {brands.map((b) => (
                    <option key={b.name} value={b.name} />
                  ))}
                </datalist>
              </Field>
            </div>
          </Section>

          <Section title="Pricing">
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Price" htmlFor="price" error={errors.price}>
                <PrefixInput id="price" prefix={env.currency} type="number" inputMode="decimal" min="0" step="any" {...bind('price')} />
              </Field>
              <Field label="Was price (optional)" htmlFor="compare" error={errors.compare_at_price} hint="Only for discounts. Shows the old price crossed out.">
                <PrefixInput id="compare" prefix={env.currency} type="number" inputMode="decimal" min="0" step="any" {...bind('compare_at_price')} />
              </Field>
            </div>
          </Section>

          <Section title="Specifications">
            <SpecsEditor specs={form.specs} onChange={set('specs')} error={errors.specs} />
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
            <Toggle id="featured" checked={form.is_featured} onChange={set('is_featured')} label="Featured" description="Listed first under Featured." />
          </Section>

          <Section title="Colours">
            <ColorsInput colors={form.colors} onChange={set('colors')} />
          </Section>

          <Section title="Media">
            <ImageUploader url={form.image_url} onChange={handleImageChange} />
            <Field label={`More photos (optional, up to ${MAX_GALLERY_PHOTOS})`}>
              <GalleryUploader
                photos={form.gallery}
                onChange={set('gallery')}
                onUploaded={(path) => setUploadedPaths((paths) => [...paths, path])}
                max={MAX_GALLERY_PHOTOS}
              />
            </Field>
            <Field label="Video link (optional)" htmlFor="video" error={errors.video_url} hint={videoHint(form.video_url)}>
              <TextInput id="video" type="url" inputMode="url" placeholder="TikTok, YouTube, Instagram…" {...bind('video_url')} />
            </Field>
          </Section>
        </div>
      </div>

      <div className="mt-4 flex justify-end lg:hidden">
        <Button type="submit" loading={saving} className="w-full sm:w-auto">
          {product ? 'Save changes' : 'Create product'}
        </Button>
      </div>
    </form>
  )
}
