import { Link } from 'react-router-dom'
import { Trash2 } from 'lucide-react'
import Button from '@/components/admin/Button'
import { Field, PrefixInput, Select, TextInput } from '@/components/admin/FormControls'
import { env } from '@/config/env'
import { MAX_OPTIONS } from '@/utils/options'
import { emptyOption } from '@/utils/productForm'

// Choices with their own prices, e.g. Storage: 128GB / 256GB. Shown in place of the single
// price once a product has options. `onRemoveAll` goes back to one price.
export default function OptionsEditor({ variations, variationId, onVariation, isAdmin, options, onChange, onRemoveAll, error }) {
  const update = (i, key, value) => onChange(options.map((o, j) => (j === i ? { ...o, [key]: value } : o)))
  const price = (i, key, title) => (
    <Field label={title} htmlFor={`option-${i}-${key}`}>
      <PrefixInput
        id={`option-${i}-${key}`}
        prefix={env.currency}
        type="number"
        inputMode="decimal"
        min="0"
        step="any"
        value={options[i][key]}
        onChange={(e) => update(i, key, e.target.value)}
      />
    </Field>
  )

  return (
    <div className="space-y-3">
      <Field
        label="Variation"
        htmlFor="variation"
        className="sm:max-w-72"
        hint={
          <Link to="/admin/variations" className="text-brand hover:underline">
            {isAdmin ? 'Add or rename variations' : 'Add a variation'}
          </Link>
        }
      >
        <Select id="variation" value={variationId} onChange={(e) => onVariation(e.target.value)}>
          <option value="">Choose, e.g. Storage</option>
          {variations.map((v) => (
            <option key={v.id} value={v.id}>
              {v.name}
            </option>
          ))}
        </Select>
      </Field>

      <ul className="space-y-3">
        {options.map((o, i) => (
          <li key={i} className="grid grid-cols-2 gap-3 rounded-xl border border-border p-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_auto] lg:max-xl:grid-cols-2">
            <Field label={`Option ${i + 1}`} htmlFor={`option-${i}-name`} className="col-span-2 sm:col-span-1 lg:max-xl:col-span-2">
              <TextInput id={`option-${i}-name`} value={o.name} onChange={(e) => update(i, 'name', e.target.value)} placeholder={i === 0 ? 'e.g. 128GB' : 'e.g. 256GB'} />
            </Field>
            {price(i, 'price', 'Price')}
            {price(i, 'compare_at_price', 'Was (optional)')}
            <div className="col-span-2 flex items-center justify-between gap-2 sm:col-span-1 sm:self-end lg:max-xl:col-span-2">
              <label className="flex h-10 cursor-pointer items-center gap-2 text-sm">
                <input type="checkbox" checked={o.is_available} onChange={(e) => update(i, 'is_available', e.target.checked)} className="size-4 accent-brand" />
                In stock
              </label>
              <button
                type="button"
                onClick={() => (options.length > 1 ? onChange(options.filter((_, j) => j !== i)) : onRemoveAll())}
                aria-label={`Remove option ${i + 1}`}
                className="flex size-10 shrink-0 items-center justify-center rounded-lg text-ink-muted hover:bg-surface-raised hover:text-danger"
              >
                <Trash2 className="size-4" />
              </button>
            </div>
          </li>
        ))}
      </ul>

      {error && (
        <p role="alert" className="text-xs text-danger">
          {error}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <Button variant="secondary" size="sm" disabled={options.length >= MAX_OPTIONS} onClick={() => onChange([...options, { ...emptyOption }])}>
          Add another option
        </Button>
        <button type="button" onClick={onRemoveAll} className="py-2 text-xs font-semibold text-ink-muted hover:text-ink hover:underline">
          Use one price instead
        </button>
      </div>
      <p className="text-xs text-ink-subtle">
        The shop list shows the cheapest option in stock. For colours at the same price, use Colours instead.
      </p>
    </div>
  )
}
