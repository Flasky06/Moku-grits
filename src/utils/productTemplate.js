import { strToU8, zipSync } from 'fflate'
import { IMPORT_COLUMNS, MAX_IMPORT_ROWS, categoryLabels } from '@/utils/productImport'

// Builds the Excel template for Admin → Products → Import. An .xlsx file is a zip of
// small XML files, so it's written directly here instead of adding a large Excel library.
// The dropdowns point at the "Lists" sheet, which holds the shop's current brands,
// categories and colours.

const XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'
const MAIN = 'xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"'
const REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'

const escapeXml = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
const letter = (i) => String.fromCharCode(65 + i) // columns A–Z are plenty here

// Cell styles, by their index in styles.xml below.
const STYLE = { normal: 0, required: 1, optional: 2, text: 3, wrap: 4 }

const cell = (col, row, text, style = STYLE.normal) =>
  `<c r="${letter(col)}${row}" s="${style}" t="inlineStr"><is><t xml:space="preserve">${escapeXml(text)}</t></is></c>`

const sheet = ({ cols, rows, extra = '', freeze = false }) =>
  `${XML}<worksheet ${MAIN}>` +
  (freeze ? '<sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>' : '') +
  `<cols>${cols.map((c, i) => `<col min="${i + 1}" max="${i + 1}" width="${c.width}" style="${c.style ?? 0}" customWidth="1"/>`).join('')}</cols>` +
  `<sheetData>${rows.map((cells, i) => `<row r="${i + 1}">${cells}</row>`).join('')}</sheetData>${extra}</worksheet>`

// One rule per column: a dropdown, or "a number above 0" for prices.
function validation(col, rule) {
  const range = `${letter(col)}2:${letter(col)}${MAX_IMPORT_ROWS + 1}`
  const shared = `allowBlank="1" showErrorMessage="1" errorTitle="${escapeXml(rule.title)}" error="${escapeXml(rule.message)}" sqref="${range}"`
  return rule.list
    ? `<dataValidation type="list" ${shared}><formula1>${escapeXml(rule.list)}</formula1></dataValidation>`
    : `<dataValidation type="decimal" operator="greaterThan" ${shared}><formula1>0</formula1></dataValidation>`
}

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
  const validations = IMPORT_COLUMNS.map(({ key }, i) => {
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
    extra: `<dataValidations count="${validations.length}">${validations.join('')}</dataValidations>`,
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
  const helpSheet = sheet({ cols: [{ width: 110 }], rows: HELP.map((line, i) => (line ? cell(0, i + 1, line, i === 0 ? STYLE.required : STYLE.normal) : '')) })

  const names = ['Products', 'Lists', 'How to fill in']
  const files = {
    '[Content_Types].xml': `${XML}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${names.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`,
    '_rels/.rels': `${XML}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${REL}/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
    'xl/workbook.xml': `${XML}<workbook ${MAIN} xmlns:r="${REL}"><sheets>${names.map((n, i) => `<sheet name="${n}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`,
    'xl/_rels/workbook.xml.rels': `${XML}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${names.map((_, i) => `<Relationship Id="rId${i + 1}" Type="${REL}/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId9" Type="${REL}/styles" Target="styles.xml"/></Relationships>`,
    'xl/styles.xml': `${XML}<styleSheet ${MAIN}><fonts count="3"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FF1F6B96"/><name val="Calibri"/></font></fonts><fills count="4"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF1F6B96"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFE6F0F6"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="5"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/><xf numFmtId="0" fontId="2" fillId="3" borderId="0" xfId="0" applyFont="1" applyFill="1"/><xf numFmtId="49" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="49" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1" applyAlignment="1"><alignment wrapText="1" vertical="top"/></xf></cellXfs></styleSheet>`,
    'xl/worksheets/sheet1.xml': products,
    'xl/worksheets/sheet2.xml': listSheet,
    'xl/worksheets/sheet3.xml': helpSheet,
  }
  return zipSync(Object.fromEntries(Object.entries(files).map(([path, xml]) => [path, strToU8(xml)])))
}
