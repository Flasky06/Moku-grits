import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, ExternalLink, PackageX } from 'lucide-react'
import Button from '@/components/admin/Button'
import { Field, PrefixInput, Select, TextArea, TextInput, Toggle } from '@/components/admin/FormControls'
import ImageUploader from '@/components/admin/ImageUploader'
import Spinner from '@/components/admin/Spinner'
import CategoryOptions from '@/components/ui/CategoryOptions'
import EmptyState from '@/components/ui/EmptyState'
import { env } from '@/config/env'
import { useAllProducts, useCategories, useProductById } from '@/hooks/useCatalogue'
import { brandList } from '@/utils/catalogue'
import { createProduct, updateProduct } from '@/services/productService'
import { deleteProductImage } from '@/services/storageService'
import { emptyProductForm, formToProduct, productToForm, validateProductForm } from '@/utils/productForm'
import { slugify } from '@/utils/slug'
import { parseVideo } from '@/utils/video'

function videoHint(value) {
  if (!value.trim()) return 'Optional. Paste a TikTok, YouTube, Instagram or Facebook link showing the item in use.'
  const video = parseVideo(value.trim())
  if (!video) return null
  if (video.embedUrl) return `${video.label} video — customers can watch it on the product page.`
  return `${video.label} link — customers will open it on ${video.platform === 'other' ? 'that site' : video.label}.`
}

function Section({ title, children }) {
  return (
    <section className="rounded-2xl border border-border bg-surface p-5 shadow-card sm:p-6">
      <h2 className="mb-4 text-sm font-semibold">{title}</h2>
      <div className="space-y-4">{children}</div>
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

      // Remove files that are no longer referenced: the previous image and abandoned uploads.
      const unused = [product?.image_path, ...uploadedPaths].filter((p) => p && p !== form.image_path)
      await Promise.all(unused.map(deleteProductImage))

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

      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-2xl font-bold tracking-tight">{product ? 'Edit product' : 'Add product'}</h1>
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

      <div className="grid gap-5 lg:grid-cols-[1fr_340px]">
        <div className="space-y-5">
          <Section title="Details">
            <Field label="Name" htmlFor="name" error={errors.name}>
              <TextInput id="name" value={form.name} onChange={handleNameChange} aria-invalid={Boolean(errors.name)} placeholder="e.g. Wireless Headphones" />
            </Field>
            <Field label="URL slug" htmlFor="slug" hint={`/products/${form.slug || slugify(form.name) || '…'}`}>
              <TextInput
                id="slug"
                value={form.slug}
                onChange={(e) => {
                  setSlugTouched(true)
                  set('slug')(slugify(e.target.value))
                }}
              />
            </Field>
            <Field label="Description" htmlFor="description">
              <TextArea id="description" rows={5} {...bind('description')} placeholder="What makes this product great?" />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Category" htmlFor="category">
                <Select id="category" {...bind('category_id')}>
                  <option value="">Uncategorised</option>
                  <CategoryOptions categories={categories} />
                </Select>
              </Field>
              <Field label="Brand" htmlFor="brand" error={errors.brand} hint="Pick an existing brand or type a new one.">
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
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Price" htmlFor="price" error={errors.price}>
                <PrefixInput id="price" prefix={env.currency} type="number" inputMode="decimal" min="0" step="any" {...bind('price')} />
              </Field>
              <Field
                label="Was price (optional)"
                htmlFor="compare"
                error={errors.compare_at_price}
                hint="Only for discounted items. Shows the old price crossed out and a % off badge."
              >
                <PrefixInput id="compare" prefix={env.currency} type="number" inputMode="decimal" min="0" step="any" {...bind('compare_at_price')} />
              </Field>
            </div>
          </Section>

          <Section title="Availability">
            <Toggle
              id="available"
              checked={form.is_available}
              onChange={set('is_available')}
              label="In stock"
              description="Turn off when this item can't be supplied right now. Customers see “Out of stock”."
            />
          </Section>
        </div>

        <div className="space-y-5">
          <Section title="Image">
            <ImageUploader url={form.image_url} onChange={handleImageChange} />
          </Section>

          <Section title="Video">
            <Field label="Video link" htmlFor="video" error={errors.video_url} hint={videoHint(form.video_url)}>
              <TextInput id="video" type="url" inputMode="url" placeholder="https://www.tiktok.com/@shop/video/…" {...bind('video_url')} />
            </Field>
          </Section>

          <Section title="Visibility">
            <Field label="Status" htmlFor="status" hint={form.status === 'active' ? 'Visible on the storefront.' : 'Hidden from customers.'}>
              <Select id="status" {...bind('status')}>
                <option value="active">Active</option>
                <option value="draft">Draft</option>
              </Select>
            </Field>
            <Toggle id="featured" checked={form.is_featured} onChange={set('is_featured')} label="Featured" description="Shown first under the Featured sort." />
          </Section>
        </div>
      </div>

      <div className="mt-6 flex justify-end lg:hidden">
        <Button type="submit" loading={saving} className="w-full sm:w-auto">
          {product ? 'Save changes' : 'Create product'}
        </Button>
      </div>
    </form>
  )
}
