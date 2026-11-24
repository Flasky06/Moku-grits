// Central access point for environment configuration.
// Only VITE_-prefixed variables are exposed to the browser. Never put the
// Supabase service-role key here — the anon key plus RLS is all the frontend needs.

export const env = {
  supabaseUrl: import.meta.env.VITE_SUPABASE_URL ?? '',
  supabaseAnonKey: import.meta.env.VITE_SUPABASE_ANON_KEY ?? '',
  storageBucket: import.meta.env.VITE_SUPABASE_STORAGE_BUCKET || 'product-images',
  storeName: import.meta.env.VITE_STORE_NAME || 'Moku Grits',
  // Moku Grits' WhatsApp line by default; override per environment if needed.
  whatsappNumber: import.meta.env.VITE_WHATSAPP_NUMBER || '254746158694',
  currency: import.meta.env.VITE_CURRENCY || 'KES',
}

export const isSupabaseConfigured = Boolean(env.supabaseUrl && env.supabaseAnonKey)
