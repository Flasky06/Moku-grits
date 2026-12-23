import { supabase } from '@/lib/supabase'
import { mockStore } from '@/data/mockStore'
import { tidyName } from '@/utils/names'
import { uniqueSlug } from '@/utils/slug'

// Brands, colours and variation names are all simple A–Z name lists managed in the admin. This builds
// the read/add/rename/delete functions for one such list.
//   table:   Supabase table, also the mockStore key ('brands' / 'colors' / 'variations')
//   inUseMessage: shown when the database refuses to delete an item products still use
//   inUse:   demo mode only — error message if the item can't be deleted, else null
//   onDelete: demo mode only — tidy products after deleting
export function namedListService({ table, setter, inUseMessage = 'Move its products to another brand first.', inUse = () => null, onDelete = () => {} }) {
  const byName = (a, b) => a.name.localeCompare(b.name)
  let cached = null // one shared request per page; any change clears it

  async function load() {
    if (!supabase) return [...mockStore[table]].sort(byName)
    const { data, error } = await supabase.from(table).select('*').order('name')
    if (error) throw error
    return data
  }

  function getAll() {
    if (!cached) {
      cached = load().catch((error) => {
        cached = null // let the next caller retry
        throw error
      })
    }
    return cached
  }

  // "Oraimo" and "oraimo " are the same (the database enforces this too).
  async function prepare(name, exceptId) {
    const all = (await getAll()).filter((x) => x.id !== exceptId)
    const key = name.trim().toLowerCase()
    if (all.some((x) => x.name.trim().toLowerCase() === key)) throw new Error(`“${name.trim()}” already exists.`)
    return { name: tidyName(name), slug: uniqueSlug(name, all.map((x) => x.slug)) }
  }

  async function create(name) {
    const values = await prepare(name)
    if (!supabase) {
      const item = { ...values, id: crypto.randomUUID(), created_at: new Date().toISOString() }
      mockStore[setter]([...mockStore[table], item])
      cached = null
      return item
    }
    const { data, error } = await supabase.from(table).insert(values).select().single()
    if (error) throw error
    cached = null
    return data
  }

  // Adds many at once (Excel import), in one request: all are saved or none are.
  // Names already in the list are left out. Returns how many were added.
  async function createMany(names) {
    const all = await getAll()
    const taken = new Set(all.map((x) => x.name.trim().toLowerCase()))
    const slugs = all.map((x) => x.slug)
    const values = []
    for (const raw of names) {
      const name = tidyName(raw)
      const key = name.toLowerCase()
      if (!name || taken.has(key)) continue
      taken.add(key)
      const slug = uniqueSlug(name, slugs)
      slugs.push(slug)
      values.push({ name, slug })
    }
    if (!values.length) return 0

    if (!supabase) {
      const now = new Date().toISOString()
      mockStore[setter]([...mockStore[table], ...values.map((v) => ({ ...v, id: crypto.randomUUID(), created_at: now }))])
      cached = null
      return values.length
    }
    const { error } = await supabase.from(table).insert(values)
    cached = null
    if (error?.code === '23505') throw new Error('Some of these were just added by someone else. Upload the file again: those will be skipped.')
    if (error) throw error
    return values.length
  }

  // Products link by id, so they show the new name straight away.
  async function rename(id, name) {
    const values = await prepare(name, id)
    if (!supabase) {
      mockStore[setter](mockStore[table].map((x) => (x.id === id ? { ...x, ...values } : x)))
      cached = null
      return
    }
    const { error } = await supabase.from(table).update(values).eq('id', id)
    if (error) throw error
    cached = null
  }

  async function remove(id) {
    if (!supabase) {
      const problem = inUse(id)
      if (problem) throw new Error(problem)
      mockStore[setter](mockStore[table].filter((x) => x.id !== id))
      onDelete(id)
      cached = null
      return
    }
    const { error } = await supabase.from(table).delete().eq('id', id)
    if (error?.code === '23503') throw new Error(inUseMessage)
    if (error) throw error
    cached = null
  }

  return { getAll, create, createMany, rename, remove }
}
