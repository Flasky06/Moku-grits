import { env } from '@/config/env'
import { supabase } from '@/lib/supabase'
import { blobToDataUrl, prepareImage } from '@/utils/image'

/**
 * Uploads a product photo and returns `{ url, path }`.
 * `path` is the storage key, kept on the product so the file can be removed later.
 * In demo mode the image is stored inline as a data URL (path is null).
 */
export async function uploadProductImage(file) {
  const blob = await prepareImage(file)

  if (!supabase) return { url: await blobToDataUrl(blob), path: null }

  const ext = blob.type === 'image/webp' ? 'webp' : file.name.split('.').pop()?.toLowerCase() || 'jpg'
  const path = `products/${crypto.randomUUID()}.${ext}`
  const bucket = supabase.storage.from(env.storageBucket)

  const { error } = await bucket.upload(path, blob, { contentType: blob.type, cacheControl: '31536000' })
  if (error) throw error

  return { url: bucket.getPublicUrl(path).data.publicUrl, path }
}

// Best effort: a leftover file is harmless, so failures are only logged.
export async function deleteProductImage(path) {
  if (!supabase || !path) return
  const { error } = await supabase.storage.from(env.storageBucket).remove([path])
  if (error) console.warn('Could not delete image', path, error)
}
