import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, CircleCheck, ImagePlus, LoaderCircle } from 'lucide-react'
import { StatusBadge } from '@/components/admin/Badges'
import Button from '@/components/admin/Button'
import PageHeader from '@/components/admin/PageHeader'
import Spinner from '@/components/admin/Spinner'
import ProductImage from '@/components/product/ProductImage'
import EmptyState from '@/components/ui/EmptyState'
import { useAllProducts } from '@/hooks/useCatalogue'
import { activateProducts, updateProduct } from '@/services/productService'
import { deleteProductImage, uploadProductImage } from '@/services/storageService'
import { formatPrice } from '@/utils/format'
import { ACCEPTED_IMAGE_TYPES, fileProblem } from '@/utils/image'

// One product: drop a photo anywhere on the row, or tap the photo box to choose one.
function PhotoRow({ product, photo, active, onSaved }) {
  const [saving, setSaving] = useState(false)
  const [dragging, setDragging] = useState(false)
  const [error, setError] = useState('')
  const inputId = `photo-${product.id}`

  async function handleFile(file) {
    if (!file || saving) return
    const problem = fileProblem(file)
    if (problem) return setError(problem)
    setError('')
    setSaving(true)
    let uploaded = null
    try {
      uploaded = await uploadProductImage(file)
      await updateProduct(product.id, { image_url: uploaded.url, image_path: uploaded.path })
      if (photo?.path) deleteProductImage(photo.path) // replaced a photo added a moment ago
      onSaved(product.id, uploaded)
    } catch (err) {
      if (uploaded?.path) deleteProductImage(uploaded.path)
      setError(err.message || 'Upload failed. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <li
      onDragOver={(e) => {
        e.preventDefault()
        setDragging(true)
      }}
      onDragLeave={(e) => !e.currentTarget.contains(e.relatedTarget) && setDragging(false)}
      onDrop={(e) => {
        e.preventDefault()
        setDragging(false)
        handleFile(e.dataTransfer.files?.[0])
      }}
      className={`relative flex items-center gap-3 p-3 sm:px-4 ${dragging ? 'bg-brand-soft ring-2 ring-brand ring-inset' : ''}`}
    >
      <input
        id={inputId}
        type="file"
        accept={ACCEPTED_IMAGE_TYPES.join(',')}
        className="peer sr-only"
        onChange={(e) => {
          const file = e.target.files?.[0]
          e.target.value = ''
          handleFile(file)
        }}
      />
      <label
        htmlFor={inputId}
        className={`flex size-20 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-xl peer-focus-visible:ring-2 peer-focus-visible:ring-brand ${
          photo ? 'border border-border' : 'border-2 border-dashed border-border-strong bg-surface-muted text-ink-subtle hover:border-brand hover:text-brand'
        }`}
      >
        <span className="sr-only">
          {photo ? 'Replace the photo of' : 'Add a photo of'} {product.name}
        </span>
        {saving ? (
          <LoaderCircle className="size-5 animate-spin text-brand" />
        ) : photo ? (
          <ProductImage src={photo.url} alt="" className="size-full" />
        ) : (
          <ImagePlus className="size-6" aria-hidden="true" />
        )}
      </label>
      <span className="min-w-0 flex-1">
        <Link to={`/admin/products/${product.id}`} className="line-clamp-2 text-sm font-semibold hover:text-brand">
          {product.name}
        </Link>
        <span className="block text-xs text-ink-subtle">{[product.brand, formatPrice(product.price)].filter(Boolean).join(' · ')}</span>
        {error && <span className="mt-1 block text-xs text-danger">{error}</span>}
      </span>
      {photo && <CircleCheck className="size-5 shrink-0 text-brand" aria-label="Photo saved" />}
      <StatusBadge status={active ? 'active' : product.status} />
    </li>
  )
}

// Admin → Products → "needs a photo": every product without a main photo, to fill in one go.
export default function AdminPhotosPage() {
  const { products, loading, error: loadError } = useAllProducts()
  // Products stay listed after their photo is saved, so it can be checked or replaced.
  const [photos, setPhotos] = useState({}) // product id → { url, path }
  const [activated, setActivated] = useState(() => new Set())
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const list = products.filter((p) => !p.image_url).sort((a, b) => (a.position ?? Infinity) - (b.position ?? Infinity))
  const left = list.filter((p) => !photos[p.id]).length
  const finished = list.filter((p) => photos[p.id] && p.status !== 'active' && !activated.has(p.id)).map((p) => p.id)

  async function handleActivate() {
    setBusy(true)
    setError('')
    try {
      await activateProducts(finished)
      setActivated((current) => new Set([...current, ...finished]))
    } catch (err) {
      setError(err.message || 'Could not make them active. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <PageHeader
        title="Needs photo"
        description={
          list.length
            ? `${left} of ${list.length} still need a photo. Drop one on a product, or tap its photo box. Each photo saves by itself.`
            : 'Products without a main photo'
        }
        actions={
          <Button to="/admin/products" variant="secondary" icon={ArrowLeft}>
            Products
          </Button>
        }
      />

      {(error || loadError) && (
        <p role="alert" className="mb-4 rounded-xl bg-red-50 p-3 text-sm text-danger">
          {error || 'Could not load the products. Check your connection and reload the page.'}
        </p>
      )}

      {loading && !products.length ? (
        <div className="flex justify-center py-20">
          <Spinner />
        </div>
      ) : list.length === 0 ? (
        !loadError && <EmptyState icon={CircleCheck} title="Every product has a photo" description="Products added without one will show up here." />
      ) : (
        <ul className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-surface shadow-card">
          {list.map((p) => (
            <PhotoRow
              key={p.id}
              product={p}
              photo={photos[p.id]}
              active={activated.has(p.id)}
              onSaved={(id, photo) => setPhotos((current) => ({ ...current, [id]: photo }))}
            />
          ))}
        </ul>
      )}

      {finished.length > 0 && (
        <div className="sticky bottom-4 z-10 mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-surface p-3 shadow-lg">
          <p className="text-sm text-ink-muted">
            {finished.length} {finished.length === 1 ? 'draft has' : 'drafts have'} a photo now.
          </p>
          <Button icon={CircleCheck} onClick={handleActivate} loading={busy}>
            Make {finished.length} active
          </Button>
        </div>
      )}
    </>
  )
}
