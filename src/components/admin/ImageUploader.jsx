import { useRef, useState } from 'react'
import { ImagePlus, LoaderCircle, Plus, Trash2, Upload, X } from 'lucide-react'
import ProductImage from '@/components/product/ProductImage'
import { uploadProductImage } from '@/services/storageService'
import { ACCEPTED_IMAGE_TYPES, MAX_UPLOAD_BYTES } from '@/utils/image'

// "Which colour is in this photo?" Only shown when the product has 2+ colours.
// `options` are the product's colours as [{ id, name }]; '' means any colour.
export function PhotoColourSelect({ value, onChange, options, label, compact = false }) {
  if (options.length < 2) return null
  const current = options.some((o) => o.id === value) ? value : ''
  return (
    <select
      value={current}
      onChange={(e) => onChange(e.target.value)}
      aria-label={label}
      className={`w-full rounded-md border border-border-strong bg-white text-ink focus:border-brand focus:outline-none ${
        compact ? 'mt-1 h-7 px-1 text-[11px]' : 'mt-2 h-9 px-2 text-sm'
      }`}
    >
      <option value="">{compact ? 'Any' : 'Any colour (shown for all)'}</option>
      {options.map((o) => (
        <option key={o.id} value={o.id}>
          {o.name}
        </option>
      ))}
    </select>
  )
}

// Returns an error message for files we can't accept, or null.
function fileProblem(file) {
  if (!ACCEPTED_IMAGE_TYPES.includes(file.type)) return 'Use JPG, PNG or WebP images.'
  if (file.size > MAX_UPLOAD_BYTES) return 'Each image must be smaller than 10 MB.'
  return null
}

// Extra photos shown after the main one. Uploads on selection (several at once) and
// reports the new list of `{ url, path, color_id? }`. `onUploaded(path)` lets the form
// clean up files that end up unused. With `colorOptions`, each photo gets a colour picker.
export function GalleryUploader({ photos, onChange, onUploaded, max, colorOptions = [] }) {
  const inputRef = useRef(null)
  const [uploading, setUploading] = useState(0)
  const [error, setError] = useState('')
  const room = max - photos.length

  async function handleFiles(fileList) {
    const files = [...(fileList ?? [])].slice(0, room)
    if (!files.length) return
    const problem = files.map(fileProblem).find(Boolean)
    if (problem) return setError(problem)

    setError('')
    setUploading(files.length)
    try {
      const uploaded = await Promise.all(files.map(uploadProductImage))
      uploaded.forEach((u) => u.path && onUploaded?.(u.path))
      onChange([...photos, ...uploaded])
    } catch (err) {
      setError(err.message || 'Upload failed. Please try again.')
    } finally {
      setUploading(0)
      if (inputRef.current) inputRef.current.value = ''
    }
  }

  return (
    <div>
      <input
        ref={inputRef}
        type="file"
        multiple
        accept={ACCEPTED_IMAGE_TYPES.join(',')}
        className="sr-only"
        id="product-gallery"
        onChange={(e) => handleFiles(e.target.files)}
      />
      <ul className={`grid gap-2 ${colorOptions.length >= 2 ? 'grid-cols-3' : 'grid-cols-4'}`}>
        {photos.map((photo, i) => (
          <li key={photo.url} className="relative">
            <ProductImage src={photo.url} alt={`Extra photo ${i + 1}`} className="aspect-square rounded-lg border border-border" />
            <button
              type="button"
              onClick={() => onChange(photos.filter((_, j) => j !== i))}
              aria-label={`Remove extra photo ${i + 1}`}
              className="absolute -top-1.5 -right-1.5 flex size-5 items-center justify-center rounded-full bg-ink text-white shadow"
            >
              <X className="size-3" />
            </button>
            <PhotoColourSelect
              compact
              value={photo.color_id ?? ''}
              onChange={(id) => onChange(photos.map((p, j) => (j === i ? { ...p, color_id: id || undefined } : p)))}
              options={colorOptions}
              label={`Colour in extra photo ${i + 1}`}
            />
          </li>
        ))}
        {Array.from({ length: uploading }, (_, i) => (
          <li key={`uploading-${i}`} className="flex aspect-square items-center justify-center rounded-lg border border-border bg-surface-muted">
            <LoaderCircle className="size-4 animate-spin text-brand" />
          </li>
        ))}
        {room > 0 && !uploading && (
          <li>
            <label
              htmlFor="product-gallery"
              className="flex aspect-square cursor-pointer items-center justify-center rounded-lg border-2 border-dashed border-border-strong text-ink-subtle hover:border-brand hover:text-brand"
              title="Add photos"
            >
              <Plus className="size-5" />
              <span className="sr-only">Add more photos</span>
            </label>
          </li>
        )}
      </ul>
      {error && <p className="mt-2 text-xs text-danger">{error}</p>}
    </div>
  )
}

// Uploads immediately on selection and reports `{ url, path }` (or nulls on remove).
export default function ImageUploader({ url, onChange }) {
  const inputRef = useRef(null)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState('')
  const [dragging, setDragging] = useState(false)

  async function handleFile(file) {
    if (!file) return
    setError('')
    const problem = fileProblem(file)
    if (problem) return setError(problem)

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
          <ProductImage src={url} alt="Product" className="aspect-square rounded-xl border border-border" />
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
          className={`flex aspect-[3/2] cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed text-center transition ${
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
