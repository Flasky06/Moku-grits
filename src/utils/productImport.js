import { flattenTree } from '@/utils/categories'

// Rules for importing products from Excel (Admin → Products → Import): the columns,
// reading rows, and checking them. Brands, categories and colours must already exist.

export const MAX_IMPORT_ROWS = 100

export const IMPORT_COLUMNS = [
  { key: 'name', label: 'Name', required: true },
  { key: 'brand', label: 'Brand', required: true },
  { key: 'category', label: 'Category', required: true },
  { key: 'price', label: 'Price', required: true },
  { key: 'old_price', label: 'Old price' },
  { key: 'color_1', label: 'Colour 1' },
  { key: 'color_2', label: 'Colour 2' },
  { key: 'color_3', label: 'Colour 3' },
  { key: 'in_stock', label: 'In stock' },
  { key: 'warranty', label: 'Warranty' },
  { key: 'description', label: 'Description' },
]

// Far past the last product; the database moves it back to "one after the last".
const END_OF_SHOP = 1_000_000

const keyOf = (text) => text.trim().replace(/\s+/g, ' ').toLowerCase()

// Excel cells arrive as text, numbers, true/false, dates or null.
const cellText = (value) => (value == null ? '' : value instanceof Date ? value.toLocaleDateString('en-GB') : String(value).trim())

// Categories in menu order. A name used in two groups gets its group in front,
// e.g. "Audio & Entertainment › Accessories".
export function categoryLabels(categories) {
  const flat = flattenTree(categories)
  const uses = {}
  for (const c of flat) uses[keyOf(c.name)] = (uses[keyOf(c.name)] ?? 0) + 1
  const groupName = Object.fromEntries(categories.map((c) => [c.id, c.name]))
  return flat.map((c) => ({
    id: c.id,
    label: uses[keyOf(c.name)] > 1 && c.parent_id ? `${groupName[c.parent_id]} › ${c.name}` : c.name,
  }))
}

const lookup = (entries) => {
  const map = new Map(entries.map(([name, id]) => [keyOf(name), id]))
  return (text) => map.get(keyOf(text)) ?? ''
}

/**
 * Turns the sheet (an array of rows, headings first) into rows for the preview.
 * `typed` keeps what the file said where it didn't match the shop, to show in the message.
 * Throws an Error with a message for the owner when the file as a whole can't be used.
 */
export function parseSheet(sheet, { brands, categories, colors }) {
  const headings = (sheet[0] ?? []).map((h) => keyOf(cellText(h)))
  const columnOf = Object.fromEntries(IMPORT_COLUMNS.map((c) => [c.key, headings.indexOf(keyOf(c.label))]))
  const missing = IMPORT_COLUMNS.filter((c) => c.required && columnOf[c.key] < 0).map((c) => c.label)
  if (missing.length) {
    throw new Error(`This file has no “${missing.join('”, “')}” column. Use the template, and keep its headings in the first row.`)
  }

  const filled = sheet
    .map((cells, i) => ({ cells, line: i + 1 }))
    .slice(1)
    .filter(({ cells }) => cells.some((c) => cellText(c) !== ''))
  if (!filled.length) throw new Error('This file has no products in it yet. Fill in at least one row.')
  if (filled.length > MAX_IMPORT_ROWS) {
    throw new Error(`This file has ${filled.length} products. The limit is ${MAX_IMPORT_ROWS}, so split it into smaller files.`)
  }

  const brandId = lookup(brands.map((b) => [b.name, b.id]))
  const categoryId = lookup(categoryLabels(categories).map((c) => [c.label, c.id]))
  const colorId = lookup(colors.map((c) => [c.name, c.id]))

  return filled.map(({ cells, line }) => {
    const get = (key) => (columnOf[key] < 0 ? '' : cellText(cells[columnOf[key]]))
    const colorNames = [get('color_1'), get('color_2'), get('color_3')]
    const stock = get('in_stock').toLowerCase()
    return {
      line,
      name: get('name').replace(/\s+/g, ' '),
      brand_id: brandId(get('brand')),
      category_id: categoryId(get('category')),
      price: get('price'),
      old_price: get('old_price'),
      color_ids: colorNames.map(colorId),
      in_stock: ['', 'yes', 'true'].includes(stock) ? 'yes' : ['no', 'false'].includes(stock) ? 'no' : '',
      warranty: get('warranty'),
      description: get('description'),
      typed: { brand: get('brand'), category: get('category'), colors: colorNames, in_stock: get('in_stock') },
    }
  })
}

const isPlainNumber = (text) => /^\d{1,9}(\.\d{1,2})?$/.test(text.trim()) && Number(text) > 0

function rowErrors(row) {
  const errors = {}
  const notInShop = (typed, noun) => (typed ? `“${typed}” isn’t in the shop. Pick a ${noun}.` : `Choose a ${noun}.`)

  if (!row.name.trim()) errors.name = 'Name is missing.'
  if (!row.brand_id) errors.brand_id = notInShop(row.typed.brand, 'brand')
  if (!row.category_id) errors.category_id = notInShop(row.typed.category, 'category')
  if (!row.price.trim()) errors.price = 'Price is missing.'
  else if (!isPlainNumber(row.price)) errors.price = 'Use a plain number like 16500.'
  if (row.old_price.trim()) {
    if (!isPlainNumber(row.old_price)) errors.old_price = 'Use a plain number like 18000, or clear it.'
    else if (!errors.price && Number(row.old_price) <= Number(row.price)) errors.old_price = 'Must be higher than the price, or clear it.'
  }
  const badColors = row.typed.colors.filter((name, i) => name && !row.color_ids[i])
  if (badColors.length) errors.color_ids = `“${badColors.join('”, “')}” isn’t in the shop. Pick a colour or clear it.`
  if (!row.in_stock) errors.in_stock = `“${row.typed.in_stock}” should be Yes or No.`
  return errors
}

/**
 * Checks every row: adds `status` ('ready' | 'problem' | 'skip'), `errors` by field and,
 * for skipped rows, `reason`. Names are compared ignoring capitals and extra spaces.
 */
export function checkRows(rows, products) {
  const inShop = new Set(products.map((p) => keyOf(p.name)))
  const seen = new Map() // name → the row it first appeared on
  return rows.map((row) => {
    const name = keyOf(row.name)
    if (name && inShop.has(name)) return { ...row, status: 'skip', reason: 'Already in the shop', errors: {} }
    if (name && seen.has(name)) return { ...row, status: 'skip', reason: `Same name as row ${seen.get(name)}`, errors: {} }
    if (name) seen.set(name, row.line)
    const errors = rowErrors(row)
    return { ...row, status: Object.keys(errors).length ? 'problem' : 'ready', errors }
  })
}

// A ready row → the values to save: a draft at the end of the shop order, without photos.
export function rowToProduct(row) {
  return {
    name: row.name.trim(),
    brand_id: row.brand_id,
    category_id: row.category_id,
    price: Number(row.price),
    compare_at_price: row.old_price.trim() ? Number(row.old_price) : null,
    color_ids: [...new Set(row.color_ids.filter(Boolean))],
    is_available: row.in_stock !== 'no',
    warranty_period: row.warranty.trim() || null,
    description: row.description.trim() || null,
    status: 'draft',
    position: END_OF_SHOP,
  }
}
