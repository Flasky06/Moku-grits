import { IMPORT_COLUMNS, MAX_IMPORT_ROWS, categoryLabels } from '@/utils/productImport'
import { STYLE, buildWorkbook, cell, helpSheet, letter, sheet, validation as rangeRule, validations } from '@/utils/xlsx'

// Builds the Excel template for Admin → Products → Import. The dropdowns point at the
// "Lists" sheet, which holds the shop's current brands, categories and colours.

const validation = (col, rule) => rangeRule(col, MAX_IMPORT_ROWS + 1, rule)

const WIDTHS = { name: 42, brand: 18, category: 32, price: 12, old_price: 12, color_1: 14, color_2: 14, color_3: 14, in_stock: 11, warranty: 16, description: 60 }

const HELP = [
  'How to fill in the Products sheet',
  '',
  'One product per row. Name, Brand, Category and Price must be filled in (dark headings). The rest can stay blank.',
  'Pick Brand, Category and Colour from the dropdowns. They must already exist in the shop.',
  'Missing one? Add it in the admin first, then download this file again.',
  'Price: a plain number like 16500. No KES, commas or /=.',
  'Old price: only for discounts. It must be higher than the price.',
  'In stock: Yes or No. Blank means Yes.',
  `Up to ${MAX_IMPORT_ROWS} products per file.`,
  'Products are saved as drafts. Add photos afterwards, then make them active.',
]

export function buildTemplate({ brands, categories, colors }) {
  const lists = [
    { heading: 'Brands', values: brands.map((b) => b.name) },
    { heading: 'Categories', values: categoryLabels(categories).map((c) => c.label) },
    { heading: 'Colours', values: colors.map((c) => c.name) },
  ]
  const source = (i) => (lists[i].values.length ? `Lists!$${letter(i)}$2:$${letter(i)}$${lists[i].values.length + 1}` : null)
  const pick = (i, noun) => ({ list: source(i), title: `${noun} not in the shop`, message: `Pick a ${noun.toLowerCase()} from the list. To add a new one, use the admin, then download this file again.` })
  const price = { title: 'Plain number only', message: 'Type a plain number like 16500, without KES or /=.' }
  const rules = {
    brand: pick(0, 'Brand'),
    category: pick(1, 'Category'),
    color_1: pick(2, 'Colour'),
    color_2: pick(2, 'Colour'),
    color_3: pick(2, 'Colour'),
    price,
    old_price: price,
    in_stock: { list: '"Yes,No"', title: 'Yes or No', message: 'Choose Yes or No, or leave it blank for Yes.' },
  }
  const columnRules = IMPORT_COLUMNS.map(({ key }, i) => {
    const rule = rules[key]
    return rule && !('list' in rule && !rule.list) ? validation(i, rule) : ''
  }).filter(Boolean)

  const products = sheet({
    freeze: true,
    cols: IMPORT_COLUMNS.map(({ key }) => ({
      width: WIDTHS[key],
      style: key === 'price' || key === 'old_price' ? STYLE.normal : key === 'description' ? STYLE.wrap : STYLE.text,
    })),
    rows: [IMPORT_COLUMNS.map((c, i) => cell(i, 1, c.label, c.required ? STYLE.required : STYLE.optional)).join('')],
    extra: validations(columnRules),
  })

  const longest = Math.max(...lists.map((l) => l.values.length))
  const listSheet = sheet({
    freeze: true,
    cols: [{ width: 24 }, { width: 44 }, { width: 20 }],
    rows: [
      lists.map((l, i) => cell(i, 1, l.heading, STYLE.required)).join(''),
      ...Array.from({ length: longest }, (_, r) => lists.map((l, i) => (r < l.values.length ? cell(i, r + 2, l.values[r]) : '')).join('')),
    ],
  })
  return buildWorkbook([
    { name: 'Products', xml: products },
    { name: 'Lists', xml: listSheet },
    { name: 'How to fill in', xml: helpSheet(HELP) },
  ])
}
