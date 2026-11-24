import { useRef, useState } from 'react'
import { ImagePlus, LoaderCircle, Trash2, Upload } from 'lucide-react'
import ProductImage from '@/components/product/ProductImage'
import { uploadProductImage } from '@/services/storageService'
import { ACCEPTED_IMAGE_TYPES, MAX_UPLOAD_BYTES } from '@/utils/image'

// Uploads immediately on selection and reports `{ url, path }` (or nulls on remove).
export default function ImageUploader({ url, onChange }) {
  const inputRef = useRef(null)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState('')
  const [dragging, setDragging] = useState(false)

  async function handleFile(file) {
    if (!file) return
    setError('')
    if (!ACCEPTED_IMAGE_TYPES.includes(file.type)) return setError('Use a JPG, PNG or WebP image.')
    if (file.size > MAX_UPLOAD_BYTES) return setError('Image must be smaller than 10 MB.')

    setUploading(true)
    try {
      onChange(await uploadProductImage(file))
    } catch (err) {
      setError(err.message || 'Upload failed. Please try again.')
    } finally {
      setUploading(false)
      if (inputRef.current) inputRef.current.value = ''
    }
  }

  function onDrop(e) {
    e.preventDefault()
    setDragging(false)
    handleFile(e.dataTransfer.files?.[0])
  }

  return (
    <div>
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPTED_IMAGE_TYPES.join(',')}
        className="sr-only"
        id="product-image"
        onChange={(e) => handleFile(e.target.files?.[0])}
      />

      {url ? (
        <div className="relative">
          <ProductImage src={url} alt="Product" className="aspect-square rounded-2xl border border-border" />
          {uploading && (
            <div className="absolute inset-0 flex items-center justify-center rounded-2xl bg-white/70">
              <LoaderCircle className="size-6 animate-spin text-brand" />
            </div>
          )}
          <div className="absolute right-3 bottom-3 flex gap-2">
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              disabled={uploading}
              className="flex h-9 items-center gap-1.5 rounded-lg bg-white/95 px-3 text-sm font-semibold text-ink shadow hover:bg-white"
            >
              <Upload className="size-4" /> Replace
            </button>
            <button
              type="button"
              onClick={() => onChange({ url: null, path: null })}
              disabled={uploading}
              aria-label="Remove image"
              className="flex size-9 items-center justify-center rounded-lg bg-white/95 text-danger shadow hover:bg-white"
            >
              <Trash2 className="size-4" />
            </button>
          </div>
        </div>
      ) : (
        <label
          htmlFor="product-image"
          onDragOver={(e) => {
            e.preventDefault()
            setDragging(true)
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          className={`flex aspect-square cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed text-center transition ${
            dragging ? 'border-brand bg-brand-soft' : 'border-border-strong bg-surface-muted hover:border-brand'
          }`}
        >
          {uploading ? (
            <LoaderCircle className="size-7 animate-spin text-brand" />
          ) : (
            <>
              <ImagePlus className="size-8 text-ink-subtle" />
              <span className="mt-3 text-sm font-semibold">Upload product photo</span>
              <span className="mt-1 text-xs text-ink-subtle">Drag & drop or tap · JPG, PNG, WebP</span>
            </>
          )}
        </label>
      )}

      {error && <p className="mt-2 text-xs text-danger">{error}</p>}
    </div>
  )
}
