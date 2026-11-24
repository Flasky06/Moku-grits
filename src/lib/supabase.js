import { createClient } from '@supabase/supabase-js'
import { env, isSupabaseConfigured } from '@/config/env'

// Null until credentials are provided; services fall back to mock data.
export const supabase = isSupabaseConfigured
  ? createClient(env.supabaseUrl, env.supabaseAnonKey)
  : null
