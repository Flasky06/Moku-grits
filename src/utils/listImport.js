import { topLevel } from '@/utils/categories'
import { STYLE, buildWorkbook, cell, helpSheet, sheet, validation, validations } from '@/utils/xlsx'

// Importing brands, colours and categories from Excel (Admin → Brands / Colours /
// Categories → Import from Excel): the template, reading the file, and checking each row.
// Names already in the shop, or repeated in the file, are skipped rather than added twice.

export const MAX_LIST_ROWS = 200

export const LIST_KINDS = {
  brands: { title: 'Brands', one: 'brand', many: 'brands', file: 'moku-grits-brands.xlsx' },
  colors: { title: 'Colours', one: 'colour', many: 'colours', file: 'moku-grits-colours.xlsx' },
  categories: { title: 'Categories', one: 'category', many: 'categories', file: 'moku-grits-categories.xlsx' },
}

// "Oraimo", " oraimo " and "ORAIMO" are the same name.
export const keyOf = (text) => String(text ?? '').trim().replace(/\s+/g, ' ').toLowerCase()
const tidy = (text) => String(text ?? '').trim().replace(/\s+/g, ' ')
const cellText = (value) => (value == null ? '' : value instanceof Date ? value.toLocaleDateString('en-GB') : tidy(value))

const sortedNames = (items) => items.map((x) => x.name).sort((a, b) => a.localeCompare(b))

// ---------- Template ----------

/**
 * The Excel template for one kind of list.
 * `items`: the shop's current brands, colours or categories (shown so people don't retype them).
 */
export function buildListTemplate(kind, items) {
  const { title, one, many } = LIST_KINDS[kind]
  const isCategories = kind === 'categories'
  const lastRow = MAX_LIST_ROWS + 1
  const groups = isCategories ? topLevel(items).map((g) => g.name) : []

  // Sheet 1: what to fill in.
  const headings = isCategories ? ['Name', 'Group'] : ['Name']
  const rules = isCategories && groups.length
    ? [
        validation(1, lastRow, {
          list: `'In the shop'!$A$2:$A$${groups.length + 1}`,
          warnOnly: true,
          title: 'New group?',
          message: 'This group isn’t in the shop yet. That’s fine if another row adds it (Name filled in, Group left empty). Otherwise pick one from the list.',
        }),
      ]
    : []
  const fill = sheet({
    freeze: true,
    cols: isCategories ? [{ width: 36, style: STYLE.text }, { width: 32, style: STYLE.text }] : [{ width: 36, style: STYLE.text }],
    rows: [headings.map((h, i) => cell(i, 1, h, i === 0 ? STYLE.required : STYLE.optional)).join('')],
    extra: validations(rules),
  })

  // Sheet 2: what the shop already has.
  const existing = isCategories
    ? sheet({
        freeze: true,
        cols: [{ width: 32 }, { width: 44 }],
        rows: [
          cell(0, 1, 'Groups', STYLE.required) + cell(1, 1, 'Categories (Group › Name)', STYLE.required),
          ...(() => {
            const byId = Object.fromEntries(items.map((c) => [c.id, c]))
            const subs = items
              .filter((c) => c.parent_id)
              .map((c) => `${byId[c.parent_id]?.name ?? '?'} › ${c.name}`)
              .sort((a, b) => a.localeCompare(b))
            const length = Math.max(groups.length, subs.length)
            return Array.from({ length }, (_, r) => (r < groups.length ? cell(0, r + 2, groups[r]) : '') + (r < subs.length ? cell(1, r + 2, subs[r]) : ''))
          })(),
        ],
      })
    : sheet({
        freeze: true,
        cols: [{ width: 36 }],
        rows: [cell(0, 1, `${title} in the shop`, STYLE.required), ...sortedNames(items).map((name, r) => cell(0, r + 2, name))],
      })

  const help = isCategories
    ? [
        'How to fill in the Categories sheet',
        '',
        'One category per row. Name must be filled in.',
        'Group: the main group it belongs under, e.g. Audio & Entertainment. Pick it from the dropdown.',
        'To add a new main group, fill in its Name and leave Group empty.',
        'You can add a new group and its categories in the same file: one row for the group (Group empty), then rows that use it as their Group.',
        'Names already in the shop are skipped, so nothing is added twice. The “In the shop” sheet lists what’s there now.',
        `Up to ${MAX_LIST_ROWS} rows per file.`,
      ]
    : [
        `How to fill in the ${title} sheet`,
        '',
        `One ${one} per row, in the Name column.`,
        `Write it the way customers should see it, e.g. ${kind === 'brands' ? 'Oraimo, JBL, Samsung' : 'Black, Rose Gold, Sky Blue'}.`,
        `${title} already in the shop are skipped, so nothing is added twice. Capitals and spaces don’t matter: “oraimo” and “Oraimo” count as the same.`,
        `The “In the shop” sheet lists the ${many} there now.`,
        `Up to ${MAX_LIST_ROWS} rows per file.`,
      ]

  return buildWorkbook([
    { name: title, xml: fill },
    { name: 'In the shop', xml: existing },
    { name: 'How to fill in', xml: helpSheet(help) },
  ])
}

// ---------- Reading and checking ----------

/**
 * Turns the first sheet (rows of cells, headings first) into rows to check.
 * Throws an Error with a message for the owner when the file as a whole can't be used.
 */
export function parseListSheet(kind, rows) {
  const { one, many } = LIST_KINDS[kind]
  const headings = (rows[0] ?? []).map((h) => keyOf(cellText(h)))
  const nameCol = headings.indexOf('name')
  const groupCol = headings.indexOf('group')
  if (nameCol < 0) throw new Error('This file has no “Name” column. Use the template, and keep its headings in the first row.')
  if (kind === 'categories' && groupCol < 0) {
    throw new Error('This file has no “Group” column. Use the Categories template, and keep its headings in the first row.')
  }

  const filled = rows
    .map((cells, i) => ({ cells, line: i + 1 }))
    .slice(1)
    .filter(({ cells }) => cells.some((c) => cellText(c) !== ''))
  if (!filled.length) throw new Error(`This file has no ${many} in it yet. Fill in at least one ${one}.`)
  if (filled.length > MAX_LIST_ROWS) {
    throw new Error(`This file has ${filled.length} rows. The limit is ${MAX_LIST_ROWS}, so split it into smaller files.`)
  }

  return filled.map(({ cells, line }) => ({
    line,
    name: cellText(cells[nameCol]),
    group: groupCol < 0 ? '' : cellText(cells[groupCol]),
  }))
}

/**
 * Marks each row: status 'ready' (will be added), 'skip' (already there or repeated) or
 * 'problem' (needs fixing in the file), with a short reason.
 * For categories, `group` is matched to a main group in the shop or one added by this file.
 */
export function checkListRows(kind, rows, items) {
  if (kind !== 'categories') {
    const inShop = new Set(items.map((x) => keyOf(x.name)))
    const seen = new Map()
    return rows.map((row) => {
      const key = keyOf(row.name)
      if (!key) return { ...row, status: 'problem', reason: 'Name is empty' }
      if (row.name.length > 60) return { ...row, status: 'problem', reason: 'Name is too long (60 letters at most)' }
      if (inShop.has(key)) return { ...row, status: 'skip', reason: 'Already in the shop' }
      if (seen.has(key)) return { ...row, status: 'skip', reason: `Same as row ${seen.get(key)}` }
      seen.set(key, row.line)
      return { ...row, status: 'ready' }
    })
  }

  const groupsInShop = new Map(topLevel(items).map((g) => [keyOf(g.name), g]))
  const subsInShop = new Set(items.filter((c) => c.parent_id).map((c) => `${c.parent_id}|${keyOf(c.name)}`))
  const subNames = new Set(items.filter((c) => c.parent_id).map((c) => keyOf(c.name)))
  // Groups this file adds (rows with no Group), so other rows can go under them.
  const newGroups = new Set(rows.filter((r) => keyOf(r.name) && r.name.length <= 60 && !keyOf(r.group) && !groupsInShop.has(keyOf(r.name))).map((r) => keyOf(r.name)))
  const seen = new Map()

  return rows.map((row) => {
    const key = keyOf(row.name)
    const groupKey = keyOf(row.group)
    if (!key) return { ...row, status: 'problem', reason: 'Name is empty' }
    if (row.name.length > 60) return { ...row, status: 'problem', reason: 'Name is too long (60 letters at most)' }
    if (groupKey && groupKey === key) return { ...row, status: 'problem', reason: 'A category can’t be its own group. Leave Group empty to make a main group.' }

    const fileKey = `${groupKey}|${key}`
    if (seen.has(fileKey)) return { ...row, status: 'skip', reason: `Same as row ${seen.get(fileKey)}` }

    if (!groupKey) {
      if (groupsInShop.has(key)) return { ...row, status: 'skip', reason: 'This group is already in the shop' }
      seen.set(fileKey, row.line)
      return { ...row, status: 'ready', note: 'New main group' }
    }

    const group = groupsInShop.get(groupKey)
    if (group) {
      if (subsInShop.has(`${group.id}|${key}`)) return { ...row, status: 'skip', reason: `Already in ${group.name}` }
      seen.set(fileKey, row.line)
      return { ...row, group: group.name, status: 'ready' }
    }
    if (newGroups.has(groupKey)) {
      seen.set(fileKey, row.line)
      return { ...row, status: 'ready', note: 'Goes under a group added by this file' }
    }
    if (subNames.has(groupKey)) {
      return { ...row, status: 'problem', reason: `“${row.group}” is a category, not a main group. Categories can only go one level deep.` }
    }
    return { ...row, status: 'problem', reason: `No group called “${row.group}”. Pick one from the list, or add a row for it with Group left empty.` }
  })
}
