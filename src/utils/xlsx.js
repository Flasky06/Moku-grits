import { strToU8, zipSync } from 'fflate'

// Writes small Excel (.xlsx) files for the admin's import templates. An .xlsx file is a
// zip of XML files, so it's built directly here instead of adding a large Excel library.

const XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'
const MAIN = 'xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"'
const REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'

export const escapeXml = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
export const letter = (i) => String.fromCharCode(65 + i) // columns A–Z are plenty here

// Cell styles, by their index in styles.xml below.
export const STYLE = { normal: 0, required: 1, optional: 2, text: 3, wrap: 4 }

export const cell = (col, row, text, style = STYLE.normal) =>
  `<c r="${letter(col)}${row}" s="${style}" t="inlineStr"><is><t xml:space="preserve">${escapeXml(text)}</t></is></c>`

/** One worksheet. `cols`: [{ width, style }]; `rows`: each row's cells as XML; `extra`: e.g. dropdown rules. */
export const sheet = ({ cols, rows, extra = '', freeze = false }) =>
  `${XML}<worksheet ${MAIN}>` +
  (freeze ? '<sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>' : '') +
  `<cols>${cols.map((c, i) => `<col min="${i + 1}" max="${i + 1}" width="${c.width}" style="${c.style ?? 0}" customWidth="1"/>`).join('')}</cols>` +
  `<sheetData>${rows.map((cells, i) => `<row r="${i + 1}">${cells}</row>`).join('')}</sheetData>${extra}</worksheet>`

/**
 * A rule for one column, rows 2 to `lastRow`: a dropdown (`list`) or "a number above 0".
 * `warnOnly`: Excel warns about a value not in the list but still lets it be typed.
 */
export function validation(col, lastRow, rule) {
  const range = `${letter(col)}2:${letter(col)}${lastRow}`
  const style = rule.warnOnly ? ' errorStyle="warning"' : ''
  const shared = `allowBlank="1" showErrorMessage="1"${style} errorTitle="${escapeXml(rule.title)}" error="${escapeXml(rule.message)}" sqref="${range}"`
  return rule.list
    ? `<dataValidation type="list" ${shared}><formula1>${escapeXml(rule.list)}</formula1></dataValidation>`
    : `<dataValidation type="decimal" operator="greaterThan" ${shared}><formula1>0</formula1></dataValidation>`
}

export const validations = (rules) => (rules.length ? `<dataValidations count="${rules.length}">${rules.join('')}</dataValidations>` : '')

const STYLES = `${XML}<styleSheet ${MAIN}><fonts count="3"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FF1F6B96"/><name val="Calibri"/></font></fonts><fills count="4"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF1F6B96"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFE6F0F6"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="5"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/><xf numFmtId="0" fontId="2" fillId="3" borderId="0" xfId="0" applyFont="1" applyFill="1"/><xf numFmtId="49" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="49" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1" applyAlignment="1"><alignment wrapText="1" vertical="top"/></xf></cellXfs></styleSheet>`

/** Zips named sheets (in order) into an .xlsx file. `sheets`: [{ name, xml }]. */
export function buildWorkbook(sheets) {
  const files = {
    '[Content_Types].xml': `${XML}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${sheets.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`,
    '_rels/.rels': `${XML}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${REL}/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
    'xl/workbook.xml': `${XML}<workbook ${MAIN} xmlns:r="${REL}"><sheets>${sheets.map((s, i) => `<sheet name="${escapeXml(s.name)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`,
    'xl/_rels/workbook.xml.rels': `${XML}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${sheets.map((_, i) => `<Relationship Id="rId${i + 1}" Type="${REL}/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId99" Type="${REL}/styles" Target="styles.xml"/></Relationships>`,
    'xl/styles.xml': STYLES,
    ...Object.fromEntries(sheets.map((s, i) => [`xl/worksheets/sheet${i + 1}.xml`, s.xml])),
  }
  return zipSync(Object.fromEntries(Object.entries(files).map(([path, xml]) => [path, strToU8(xml)])))
}

/** A "How to fill in" sheet: the first line is the heading. */
export const helpSheet = (lines) =>
  sheet({ cols: [{ width: 110 }], rows: lines.map((line, i) => (line ? cell(0, i + 1, line, i === 0 ? STYLE.required : STYLE.normal) : '')) })

/** Starts a download of an .xlsx file made by buildWorkbook. */
export function downloadXlsx(bytes, fileName) {
  const file = new Blob([bytes], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
  const link = document.createElement('a')
  link.href = URL.createObjectURL(file)
  link.download = fileName
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 10_000)
}
