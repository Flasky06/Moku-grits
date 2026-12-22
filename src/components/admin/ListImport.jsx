import { useRef, useState } from 'react'
import { ChevronDown, Download, FileSpreadsheet, Upload } from 'lucide-react'
import Button from '@/components/admin/Button'
import { LIST_KINDS, MAX_LIST_ROWS, buildListTemplate, checkListRows, parseListSheet } from '@/utils/listImport'
import { downloadXlsx } from '@/utils/xlsx'

const BADGE = {
  ready: 'bg-brand-soft text-brand',
  skip: 'bg-surface-raised text-ink-muted',
  problem: 'bg-red-50 text-danger',
}
const BADGE_TEXT = { ready: 'Will be added', skip: 'Skipped', problem: 'Fix in the file' }

/**
 * "Import from Excel" for Brands, Colours or Categories. Folds open under the add form:
 * download the template, upload it, see every row checked, then add the new ones.
 *   kind:       'brands' | 'colors' | 'categories'
 *   items:      what the shop has now (to skip repeats and fill the template)
 *   importRows: (readyRows) => Promise<string>, saves and returns a short "Added …" message
 *   onDone:     reloads the page's list
 */
export default function ListImport({ kind, items, importRows, onDone }) {
  const { one, many, file } = LIST_KINDS[kind]
  const [open, setOpen] = useState(false)
  const [fileName, setFileName] = useState('')
  const [rows, setRows] = useState(null)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [done, setDone] = useState('')
  const [dragging, setDragging] = useState(false)
  const inputRef = useRef(null)

  const ready = rows?.filter((r) => r.status === 'ready') ?? []
  const skipped = rows?.filter((r) => r.status === 'skip').length ?? 0
  const problems = rows?.filter((r) => r.status === 'problem').length ?? 0

  function reset() {
    setRows(null)
    setFileName('')
    setError('')
    setDone('')
    if (inputRef.current) inputRef.current.value = ''
  }

  function downloadTemplate() {
    setError('')
    try {
      downloadXlsx(buildListTemplate(kind, items), file)
    } catch {
      setError('Could not make the template. Please reload the page and try again.')
    }
  }

  async function readFile(picked) {
    if (!picked) return
    reset()
    if (!/\.xlsx$/i.test(picked.name)) {
      setError('Please choose an Excel file (.xlsx). In Excel, use File → Save As → Excel Workbook.')
      return
    }
    try {
      const { readSheet } = await import('read-excel-file/browser')
      const sheet = await readSheet(picked).catch(() => {
        throw new Error('This file couldn’t be read. Open it in Excel, save it again as .xlsx, and try once more.')
      })
      setRows(checkListRows(kind, parseListSheet(kind, sheet), items))
      setFileName(picked.name)
    } catch (err) {
      setError(err.message)
    }
  }

  async function handleImport() {
    setSaving(true)
    setError('')
    try {
      const message = await importRows(ready)
      setRows(null)
      setDone(message)
      onDone()
    } catch (err) {
      setError(err.message || 'Could not save. Nothing was added; please try again.')
      onDone()
    } finally {
      setSaving(false)
    }
  }

  return (
    <section className="mt-4 overflow-hidden rounded-2xl border border-border bg-surface shadow-card">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-surface-muted/60 sm:px-5"
      >
        <FileSpreadsheet className="size-5 shrink-0 text-brand" aria-hidden="true" />
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-semibold">Import from Excel</span>
          <span className="block text-xs text-ink-muted">Add many {many} at once</span>
        </span>
        <ChevronDown className={`size-4 shrink-0 text-ink-subtle transition ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
      </button>

      {open && (
        <div className="border-t border-border p-4 sm:p-5">
          {error && (
            <p role="alert" className="mb-4 rounded-xl bg-red-50 p-3 text-sm text-danger">
              {error}
            </p>
          )}

          {done ? (
            <div className="rounded-xl bg-brand-soft p-4">
              <p className="font-semibold text-brand">{done}</p>
              <Button variant="secondary" size="sm" onClick={reset} className="mt-3">
                Import another file
              </Button>
            </div>
          ) : !rows ? (
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <p className="text-sm font-semibold">1. Download the template</p>
                <p className="mt-1 text-sm text-ink-muted">
                  {kind === 'categories'
                    ? 'Fill in Name, and pick the Group it goes under. Leave Group empty for a new main group.'
                    : `One ${one} per row. It also lists the ${many} already in the shop.`}
                </p>
                <Button variant="secondary" size="sm" icon={Download} onClick={downloadTemplate} className="mt-3">
                  Download template
                </Button>
              </div>
              <div>
                <p className="text-sm font-semibold">2. Upload the filled-in file</p>
                <p className="mt-1 text-sm text-ink-muted">You’ll see every row before anything is saved. Up to {MAX_LIST_ROWS} rows.</p>
                <input
                  ref={inputRef}
                  type="file"
                  id={`list-import-${kind}`}
                  accept=".xlsx"
                  className="peer sr-only"
                  onChange={(e) => readFile(e.target.files?.[0])}
                />
                <label
                  htmlFor={`list-import-${kind}`}
                  onDragOver={(e) => {
                    e.preventDefault()
                    setDragging(true)
                  }}
                  onDragLeave={() => setDragging(false)}
                  onDrop={(e) => {
                    e.preventDefault()
                    setDragging(false)
                    readFile(e.dataTransfer.files?.[0])
                  }}
                  className={`mt-3 flex cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-dashed px-4 py-4 text-sm font-semibold transition peer-focus-visible:ring-2 peer-focus-visible:ring-brand ${
                    dragging ? 'border-brand bg-brand-soft text-brand' : 'border-border-strong text-ink-muted hover:border-brand hover:text-brand'
                  }`}
                >
                  <Upload className="size-4" aria-hidden="true" /> Choose the file or drag it here
                </label>
              </div>
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
                <span className="font-semibold">{fileName}</span>
                <span className="font-semibold text-brand">{ready.length} to add</span>
                {skipped > 0 && <span className="text-ink-muted">{skipped} skipped</span>}
                {problems > 0 && <span className="font-semibold text-danger">{problems} to fix</span>}
              </div>

              <ul className="mt-3 max-h-96 divide-y divide-border overflow-y-auto rounded-xl border border-border">
                {rows.map((r) => (
                  <li key={r.line} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2 text-sm">
                    <span className="w-12 shrink-0 text-xs text-ink-subtle tabular-nums">Row {r.line}</span>
                    <span className="min-w-0 flex-1">
                      <span className="font-medium">{r.name || '(empty)'}</span>
                      {kind === 'categories' && <span className="text-ink-muted"> {r.group ? `in ${r.group}` : '· main group'}</span>}
                      {(r.reason || r.note) && <span className="block text-xs text-ink-muted">{r.reason || r.note}</span>}
                    </span>
                    <span className={`rounded-lg px-2 py-0.5 text-xs font-semibold whitespace-nowrap ${BADGE[r.status]}`}>{BADGE_TEXT[r.status]}</span>
                  </li>
                ))}
              </ul>

              {problems > 0 && (
                <p className="mt-3 text-sm text-ink-muted">
                  Rows to fix are left out. Correct them in Excel and upload again; anything already added will then be skipped.
                </p>
              )}

              <div className="mt-4 flex flex-wrap gap-2">
                <Button onClick={handleImport} loading={saving} disabled={!ready.length}>
                  Add {ready.length} {ready.length === 1 ? one : many}
                </Button>
                <Button variant="secondary" onClick={reset} disabled={saving}>
                  Choose another file
                </Button>
              </div>
            </>
          )}
        </div>
      )}
    </section>
  )
}
