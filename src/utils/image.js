const MAX_SIZE = 1200
const QUALITY = 0.85

export const ACCEPTED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp']
const MAX_UPLOAD_BYTES = 10 * 1024 * 1024

// Returns an error message for files we can't accept, or null.
export function fileProblem(file) {
  if (!ACCEPTED_IMAGE_TYPES.includes(file.type)) return 'Use JPG, PNG or WebP images.'
  if (file.size > MAX_UPLOAD_BYTES) return 'Each image must be smaller than 10 MB.'
  return null
}

// Downscales large photos to at most 1200px and re-encodes as WebP before upload.
// Safari can't write WebP (it silently returns a much bigger PNG), so it gets JPEG.
// Keeps storage small and pages fast; falls back to the original file if anything fails.
export async function prepareImage(file) {
  try {
    const bitmap = await createImageBitmap(file)
    const scale = Math.min(1, MAX_SIZE / Math.max(bitmap.width, bitmap.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(bitmap.width * scale)
    canvas.height = Math.round(bitmap.height * scale)
    const ctx = canvas.getContext('2d')
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    bitmap.close()
    const encode = (type) => new Promise((resolve) => canvas.toBlob(resolve, type, QUALITY))
    const webp = await encode('image/webp')
    if (webp?.type === 'image/webp') return webp
    // JPEG has no transparency: put white behind see-through areas, not black.
    ctx.globalCompositeOperation = 'destination-over'
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    return (await encode('image/jpeg')) ?? file
  } catch {
    return file
  }
}

export function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result)
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(blob)
  })
}
