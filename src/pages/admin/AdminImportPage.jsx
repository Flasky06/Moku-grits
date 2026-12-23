import { useEffect, useMemo, useRef, useState } from 'react'
import { CircleAlert, CircleCheck, FileSpreadsheet, Pencil, Trash2, Upload } from 'lucide-react'
import Button from '@/components/admin/Button'
import ConfirmDialog from '@/components/admin/ConfirmDialog'
import ImportRowEditor from '@/components/admin/ImportRowEditor'
import PageHeader from '@/components/admin/PageHeader'
import Spinner from '@/components/admin/Spinner'
import { useAuth } from '@/context/AuthContext'
import { useAllProducts, useBrands, useCategories, useColors } from '@/hooks/useCatalogue'
import { createProducts, deleteProductsById, getAllProducts } from '@/services/productService'
import { formatPrice } from '@/utils/format'
import { MAX_IMPORT_ROWS, checkRows, parseSheet, rowToProduct } from '@/utils/productImport'

const plural = (n, word = 'product') => `${n} ${word}${n === 1 ? '' : 's'}`
const card = 'rounded-2xl border border-border bg-surface shadow-card'

const STATUS = {
  ready: { label: 'Ready', look: 'bg-brand-soft text-brand' },
  problem: { label: 'Needs fixing', look: 'bg-red-50 text-danger' },
  skip: { label: 'Skipped', look: 'bg-surface-raised text-ink-muted' },
}

function Step({ number, title, children }) {
  return (
    <section className={`${card} p-5`}>
      <h2 className="flex items-center gap-2.5 font-semibold">
        <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-brand text-sm text-white">{number}</span>
        {title}
      </h2>
      <div className="mt-3 text-sm text-ink-muted">{children}</div>
    </section>
  )
}

export default function AdminImportPage() {
  const { isAdmin } = useAuth()
  const { products, loading: loadingProducts, error: productsError, reload } = useAllProducts()
  const { brands, loading: loadingBrands, error: brandsError } = useBrands()
  const { categories, loading: loadingCategories, error: categoriesError } = useCategories()
  const { colors, loading: loadingColors, error: colorsError } = useColors()
  const loading = loadingProducts || loadingBrands || loadingCategories || loadingColors
  const loadError = productsError || brandsError || categoriesError || colorsError

  const inputRef = useRef(null)
  const [fileName, setFileName] = useState('')
  const [rows, setRows] = useState(null) // null until a file is read
  const [open, setOpen] = useState(() => new Set()) // lines whose editor is showing
  const [result, setResult] = useState(null) // { ids, colorsSaved, undone }
  const [busy, setBusy] = useState(false)
  const [confirmUndo, setConfirmUndo] = useState(false)
  const [error, setError] = useState('')
  const [dragging, setDragging] = useState(false)

  const checked = useMemo(() => (rows ? checkRows(rows, products) : []), [rows, products])
  const count = (status) => checked.filter((r) => r.status === status).length
  const ready = count('ready')
  const problems = count('problem')
  const skipped = count('skip')

  const unsaved = Boolean(rows) && !result
  useEffect(() => {
    if (!unsaved) return
    const warn = (e) => e.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [unsaved])

  async function downloadTemplate() {
    setError('')
    try {
      const { buildTemplate } = await import('@/utils/productTemplate')
      const file = new Blob([buildTemplate({ brands, categories, colors })], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      })
      const link = document.createElement('a')
      link.href = URL.createObjectURL(file)
      link.download = 'moku-grits-products.xlsx'
      link.click()
      setTimeout(() => URL.revokeObjectURL(link.href), 10_000)
    } catch {
      setError('Could not make the template. Please reload the page and try again.')
    }
  }

  async function readFile(file) {
    if (!file) return
    setError('')
    if (!/\.xlsx$/i.test(file.name)) {
      return setError('Use an Excel file ending in .xlsx. In Excel, choose File → Save As → Excel Workbook.')
    }

    setBusy(true)
    try {
      const { readSheet } = await import('read-excel-file/browser')
      const sheet = await readSheet(file).catch(() => {
        throw new Error('This file could not be read. Save it again in Excel as an Excel Workbook (.xlsx).')
      })
      const parsed = parseSheet(sheet, { brands, categories, colors })
      // Rows to fix come first. The order then stays put while they're being fixed.
      const status = new Map(checkRows(parsed, products).map((r) => [r.line, r.status]))
      const rank = { problem: 0, ready: 1, skip: 2 }
      setRows([...parsed].sort((a, b) => rank[status.get(a.line)] - rank[status.get(b.line)] || a.line - b.line))
      setOpen(new Set(parsed.filter((r) => status.get(r.line) === 'problem').map((r) => r.line)))
      setFileName(file.name)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
      if (inputRef.current) inputRef.current.value = '' // lets the same file be chosen again
    }
  }

  const changeRow = (line, values) => setRows((all) => all.map((r) => (r.line === line ? { ...r, ...values } : r)))
  const removeRow = (line) => setRows((all) => all.filter((r) => r.line !== line))
  const toggle = (line) =>
    setOpen((current) => {
      const next = new Set(current)
      if (!next.delete(line)) next.add(line)
      return next
    })

  function startOver() {
    setRows(null)
    setResult(null)
    setError('')
    reload()
  }

  async function handleImport() {
    setBusy(true)
    setError('')
    try {
      // Check against the shop as it is now, in case someone added products meanwhile.
      const good = checkRows(rows, await getAllProducts()).filter((r) => r.status === 'ready')
      if (good.length !== ready) {
        reload()
        throw new Error('The shop changed while you were checking. The list is updated, so please look it over and import again.')
      }
      good.sort((a, b) => a.line - b.line) // saved in the file's order, not the preview's
      setResult(await createProducts(good.map(rowToProduct)))
      window.scrollTo(0, 0)
    } catch (err) {
      setError(err.message || 'Could not import the products. Nothing was saved.')
      window.scrollTo(0, 0)
    } finally {
      setBusy(false)
    }
  }

  async function handleUndo() {
    setBusy(true)
    setError('')
    try {
      await deleteProductsById(result.ids)
      setResult({ ...result, undone: true })
    } catch (err) {
      setError(err.message || 'Could not undo the whole import. Try again.')
    } finally {
      setBusy(false)
      setConfirmUndo(false)
    }
  }

  const header = (
    <>
      <PageHeader
        title="Import from Excel"
        description="Add many products at once. They are saved as drafts, so customers don’t see them until you make them active."
        actions={
          <Button to="/admin/products" variant="secondary">
            Back to products
          </Button>
        }
      />
      {(error || loadError) && (
        <p role="alert" className="mb-4 rounded-xl bg-red-50 p-3 text-sm text-danger">
          {error || 'Could not load the shop’s products and lists. Check your connection and reload the page.'}
        </p>
      )}
    </>
  )

  if (result) {
    return (
      <>
        {header}
        <div className={`${card} p-6 text-center sm:p-10`}>
          {result.undone ? (
            <>
              <h2 className="text-lg font-semibold">Import undone</h2>
              <p className="mt-1 text-sm text-ink-muted">{plural(result.ids.length)} removed. The rest of the shop is unchanged.</p>
            </>
          ) : (
            <>
              <CircleCheck className="mx-auto size-10 text-brand" aria-hidden="true" />
              <h2 className="mt-3 text-lg font-semibold">{plural(result.ids.length)} imported as drafts</h2>
              <p className="mt-1 text-sm text-ink-muted">Next, add a photo to each one and make them active.</p>
              {!result.colorsSaved && (
                <p className="mx-auto mt-3 max-w-md rounded-xl bg-red-50 p-3 text-sm text-danger">
                  The products were saved, but their colours were not. Add the colours on each product’s page.
                </p>
              )}
            </>
          )}
          <div className="mt-6 flex flex-wrap justify-center gap-2">
            {!result.undone && (
              <Button to="/admin/products/photos">
                Add photos
              </Button>
            )}
            <Button variant="secondary" onClick={startOver}>
              Import another file
            </Button>
            {isAdmin && !result.undone && (
              <Button variant="ghost" onClick={() => setConfirmUndo(true)}>
                Undo import
              </Button>
            )}
          </div>
        </div>
        <ConfirmDialog
          open={confirmUndo}
          title="Undo this import?"
          message={`The ${plural(result.ids.length)} just imported will be deleted, with any changes made to them since. This can’t be undone.`}
          confirmLabel={`Delete ${plural(result.ids.length)}`}
          loading={busy}
          onConfirm={handleUndo}
          onCancel={() => setConfirmUndo(false)}
        />
      </>
    )
  }

  if (!rows) {
    if (loading) {
      return (
        <>
          {header}
          <div className="flex justify-center py-20">
            <Spinner />
          </div>
        </>
      )
    }
    if (loadError) return header
    return (
      <>
        {header}
        <div className="grid gap-4 lg:grid-cols-2">
          <Step number={1} title="Download the template and fill it in">
            <p>
              It has dropdowns with your brands, categories and colours. Only the name, brand, category and price are needed; the rest can be added
              later.
            </p>
            <p className="mt-2">Brands, categories and colours must already be in the shop. If one is missing, add it first, then download a new template.</p>
            <Button variant="secondary" onClick={downloadTemplate} className="mt-4">
              Download template
            </Button>
          </Step>
          <Step number={2} title="Upload the filled-in file">
            <p>You’ll see every product before anything is saved. Up to {MAX_IMPORT_ROWS} products per file.</p>
            <input ref={inputRef} type="file" id="import-file" accept=".xlsx" className="peer sr-only" onChange={(e) => readFile(e.target.files?.[0])} />
            <label
              htmlFor="import-file"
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
              className={`mt-4 flex cursor-pointer flex-col items-center gap-2 rounded-xl border-2 border-dashed px-4 py-8 text-center transition peer-focus-visible:ring-2 peer-focus-visible:ring-brand ${
                dragging ? 'border-brand bg-brand-soft' : 'border-border-strong bg-surface-muted hover:border-brand'
              }`}
            >
              {busy ? <Spinner /> : <Upload className="size-7 text-ink-subtle" aria-hidden="true" />}
              <span className="font-semibold text-ink">Choose the Excel file</span>
              <span className="text-xs">or drag it here · .xlsx</span>
            </label>
          </Step>
        </div>
      </>
    )
  }

  return (
    <>
      {header}
      <div className={`${card} mb-4 flex flex-wrap items-center gap-x-5 gap-y-2 p-4 text-sm`}>
        <span className="flex min-w-0 items-center gap-2 font-semibold">
          <FileSpreadsheet className="size-4 shrink-0 text-brand" aria-hidden="true" />
          <span className="truncate">{fileName}</span>
        </span>
        <span>{ready} ready</span>
        {problems > 0 && <span className="font-semibold text-danger">{problems} to fix</span>}
        {skipped > 0 && <span className="text-ink-muted">{skipped} skipped</span>}
        <button type="button" onClick={startOver} disabled={busy} className="font-semibold text-brand hover:underline sm:ml-auto">
          Choose another file
        </button>
      </div>

      <ul className="space-y-2">
        {checked.map((row) => {
          const editing = open.has(row.line)
          const brand = brands.find((b) => b.id === row.brand_id)?.name
          const category = categories.find((c) => c.id === row.category_id)?.name
          const price = row.price && !row.errors.price ? formatPrice(Number(row.price)) : null
          const badge = `rounded-full px-2.5 py-1 text-xs font-semibold ${STATUS[row.status].look}`
          return (
            <li key={row.line} className={`${card} overflow-hidden`}>
              <div className="flex items-center gap-2 p-3 sm:gap-3 sm:px-4">
                <span className="w-11 shrink-0 text-xs text-ink-subtle">Row {row.line}</span>
                <span className="min-w-0 flex-1">
                  <span className="line-clamp-3 text-sm font-semibold sm:line-clamp-2">{row.name || 'No name'}</span>
                  <span className="block truncate text-xs text-ink-subtle">
                    {row.status === 'skip' ? row.reason : [brand, category, price].filter(Boolean).join(' · ') || 'Nothing filled in yet'}
                  </span>
                  {/* Under the name on phones, so the name has room. */}
                  <span className={`mt-1.5 inline-block sm:hidden ${badge}`}>{STATUS[row.status].label}</span>
                </span>
                <span className={`hidden shrink-0 sm:block ${badge}`}>{STATUS[row.status].label}</span>
                <span className="flex shrink-0">
                  <button
                    type="button"
                    onClick={() => toggle(row.line)}
                    aria-expanded={editing}
                    aria-label={`${editing ? 'Close' : 'Edit'} row ${row.line}`}
                    className={`flex size-9 items-center justify-center rounded-lg hover:bg-surface-raised ${editing ? 'text-brand' : 'text-ink-muted'}`}
                  >
                    <Pencil className="size-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeRow(row.line)}
                    aria-label={`Leave out row ${row.line}`}
                    title="Leave this row out"
                    className="flex size-9 items-center justify-center rounded-lg text-ink-muted hover:bg-surface-raised hover:text-danger"
                  >
                    <Trash2 className="size-4" />
                  </button>
                </span>
              </div>
              {editing && (
                <ImportRowEditor row={row} brands={brands} categories={categories} colors={colors} onChange={(values) => changeRow(row.line, values)} />
              )}
            </li>
          )
        })}
      </ul>
      {checked.length === 0 && <p className="py-10 text-center text-sm text-ink-subtle">Every row was left out. Choose another file.</p>}

      <div className="sticky bottom-4 z-10 mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-surface p-3 shadow-lg">
        <p className="flex items-center gap-2 text-sm text-ink-muted">
          {problems > 0 && <CircleAlert className="size-4 shrink-0 text-danger" aria-hidden="true" />}
          {problems > 0 ? `${plural(problems, 'row')} still to fix. Only ready rows are imported.` : 'Saved as drafts at the end of the shop.'}
        </p>
        <Button onClick={handleImport} loading={busy} disabled={!ready}>
          Import {plural(ready)}
        </Button>
      </div>
    </>
  )
}
