import { supabase } from '@/lib/supabase'
import { mockStore } from '@/data/mockStore'
import { MIN_PASSWORD, normalizeUsername, USERNAME_PATTERN } from '@/services/authService'

// Team accounts (admin only). The admin creates each account with a username and password;
// the Supabase functions in schema.sql check permissions and do the work in the database.

function validateAccount({ username, password }) {
  if (!USERNAME_PATTERN.test(normalizeUsername(username))) {
    throw new Error('Usernames are 3–32 characters: letters, numbers, dots, dashes or underscores.')
  }
  validatePassword(password)
}

function validatePassword(password) {
  if ((password ?? '').length < MIN_PASSWORD) throw new Error(`Passwords must be at least ${MIN_PASSWORD} characters.`)
}

const stripPassword = ({ password: _password, ...member }) => member

export async function getTeam() {
  if (!supabase) return mockStore.team.map(stripPassword)

  const { data, error } = await supabase.from('profiles').select('*').order('created_at')
  if (error) throw error
  return data
}

/** @param {{ username: string, password: string, role: 'admin' | 'staff', full_name?: string }} input */
export async function createAccount({ username, password, role, full_name = '' }) {
  validateAccount({ username, password })
  const name = full_name.trim() || null

  if (!supabase) {
    const uname = normalizeUsername(username)
    if (mockStore.team.some((m) => m.username === uname)) throw new Error(`The username "${uname}" is already taken.`)
    const member = { id: crypto.randomUUID(), username: uname, full_name: name, role, is_active: true, password, created_at: new Date().toISOString() }
    mockStore.setTeam([...mockStore.team, member])
    return stripPassword(member)
  }

  const { error } = await supabase.rpc('create_team_account', {
    p_username: username,
    p_password: password,
    p_role: role,
    p_full_name: name,
  })
  if (error) throw error
}

export async function setPassword(userId, password) {
  validatePassword(password)

  if (!supabase) {
    mockStore.setTeam(mockStore.team.map((m) => (m.id === userId ? { ...m, password } : m)))
    return
  }

  const { error } = await supabase.rpc('set_team_password', { p_user_id: userId, p_password: password })
  if (error) throw error
}

/** Change a member's name or role, or switch their access off/on. */
export async function updateMember(id, changes) {
  const values = {}
  if (changes.role) values.role = changes.role
  if (typeof changes.is_active === 'boolean') values.is_active = changes.is_active
  if (typeof changes.full_name === 'string') values.full_name = changes.full_name.trim() || null

  if (!supabase) {
    mockStore.setTeam(mockStore.team.map((m) => (m.id === id ? { ...m, ...values } : m)))
    return
  }

  const { error } = await supabase.from('profiles').update(values).eq('id', id)
  if (error) throw error
}

export async function deleteAccount(id) {
  if (!supabase) {
    mockStore.setTeam(mockStore.team.filter((m) => m.id !== id))
    return
  }

  const { error } = await supabase.rpc('delete_team_account', { p_user_id: id })
  if (error) throw error
}

// Suggests a readable random password (no look-alike characters).
export function generatePassword(length = 12) {
  const chars = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789'
  const bytes = crypto.getRandomValues(new Uint8Array(length))
  return Array.from(bytes, (b) => chars[b % chars.length]).join('')
}
