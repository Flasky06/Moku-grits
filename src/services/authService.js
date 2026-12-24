import { supabase } from '@/lib/supabase'
import { mockStore } from '@/data/mockStore'

// Team members sign in with a username and password. The admin creates every account.
// Access comes from the user's row in `profiles` (role + is_active); RLS enforces the same
// rules in the database (is_admin / is_team_member in schema.sql).
export const ROLES = {
  admin: { label: 'Admin', description: 'Everything, including team accounts' },
  staff: { label: 'Staff', description: 'Add and edit products; add categories, brands and colours' },
}

// Supabase logins are email-based, so usernames map to an internal address that is never
// emailed. Must match public.username_to_email() in supabase/schema.sql.
const AUTH_EMAIL_DOMAIN = 'users.mokugrits.local'
export const normalizeUsername = (username) => username.trim().toLowerCase()
const usernameToEmail = (username) => `${normalizeUsername(username)}@${AUTH_EMAIL_DOMAIN}`

export const USERNAME_PATTERN = /^[a-z0-9._-]{3,32}$/
export const MIN_PASSWORD = 8

export const hasAccess = (profile) => Boolean(profile?.is_active && ROLES[profile.role])

const WRONG_LOGIN = 'Incorrect username or password.'
const NO_ACCESS = 'This account has been switched off. Ask the store admin.'

/* Demo mode (no Supabase): accounts live in the demo store with plain passwords. */
const DEMO_KEY = 'demo-session-user'

function demoSession() {
  try {
    const id = sessionStorage.getItem(DEMO_KEY)
    return id && mockStore.team.some((m) => m.id === id) ? { user: { id } } : null
  } catch {
    return null
  }
}

export async function getSession() {
  if (!supabase) return demoSession()
  const { data, error } = await supabase.auth.getSession()
  if (error) throw error
  return data.session
}

export function onAuthChange(callback) {
  if (!supabase) return () => {}
  const { data } = supabase.auth.onAuthStateChange((_event, session) => callback(session))
  return () => data.subscription.unsubscribe()
}

export async function getProfile(userId) {
  if (!userId) return null
  if (!supabase) {
    const member = mockStore.team.find((m) => m.id === userId)
    if (!member) return null
    const { password: _password, ...profile } = member
    return profile
  }

  const { data, error } = await supabase.from('profiles').select('*').eq('id', userId).maybeSingle()
  if (error) throw error
  return data
}

// Signs straight back out if the account is switched off or has no team profile.
export async function signIn({ username, password }) {
  if (!supabase) {
    const member = mockStore.team.find((m) => m.username === normalizeUsername(username) && m.password === password)
    if (!member) throw new Error(WRONG_LOGIN)
    if (!member.is_active) throw new Error(NO_ACCESS)
    try {
      sessionStorage.setItem(DEMO_KEY, member.id)
    } catch {
      // Session lasts until reload.
    }
    return { user: { id: member.id } }
  }

  const { data, error } = await supabase.auth.signInWithPassword({ email: usernameToEmail(username), password })
  if (error) throw new Error(error.message === 'Invalid login credentials' ? WRONG_LOGIN : error.message)
  if (!hasAccess(await getProfile(data.user.id))) {
    await supabase.auth.signOut()
    throw new Error(NO_ACCESS)
  }
  return data.session
}

// `thisDevice`: leave the person's other devices signed in. Also works without internet.
export async function signOut({ thisDevice = false } = {}) {
  if (!supabase) {
    try {
      sessionStorage.removeItem(DEMO_KEY)
    } catch {
      // Nothing to clear.
    }
    return
  }
  const { error } = await supabase.auth.signOut({ scope: thisDevice ? 'local' : 'global' })
  if (error) throw error
}
