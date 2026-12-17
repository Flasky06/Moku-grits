import { mockBrands, mockCategories, mockColors, mockProducts, mockTeam } from '@/data/mockData'

// Editable in-browser catalogue for demo mode (no Supabase).
// Admin changes are saved to localStorage so the storefront in the same
// browser reflects them. Real deployments use Supabase instead.
const STORAGE_KEY = 'demo-catalogue-v16'

function seed() {
  return {
    categories: structuredClone(mockCategories),
    brands: structuredClone(mockBrands),
    colors: structuredClone(mockColors),
    // Shop order: featured first, then A–Z, numbered 1..N (like the live migration).
    products: structuredClone(mockProducts)
      .sort((a, b) => Number(b.is_featured) - Number(a.is_featured) || a.name.localeCompare(b.name))
      .map((p, i) => ({ ...p, position: i + 1 })),
    team: structuredClone(mockTeam),
  }
}

function load() {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY))
    if (Array.isArray(stored?.products) && Array.isArray(stored?.categories) && Array.isArray(stored?.brands) && Array.isArray(stored?.colors) && Array.isArray(stored?.team)) return stored
  } catch {
    // Fall through to seed data.
  }
  return seed()
}

let state = load()

function persist() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch (err) {
    // Most likely the quota was exceeded by uploaded images; keep working in memory.
    console.warn('Demo data could not be saved to localStorage', err)
  }
}

export const mockStore = {
  get products() {
    return state.products
  },
  get categories() {
    return state.categories
  },
  get brands() {
    return state.brands
  },
  get colors() {
    return state.colors
  },
  get team() {
    return state.team
  },
  setProducts(products) {
    state = { ...state, products }
    persist()
  },
  setCategories(categories) {
    state = { ...state, categories }
    persist()
  },
  setBrands(brands) {
    state = { ...state, brands }
    persist()
  },
  setColors(colors) {
    state = { ...state, colors }
    persist()
  },
  setTeam(team) {
    state = { ...state, team }
    persist()
  },
  reset() {
    state = seed()
    persist()
  },
}
