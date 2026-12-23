import { Field, Select, TextArea, TextInput } from '@/components/admin/FormControls'
import CategoryOptions from '@/components/ui/CategoryOptions'
import { categoryHint } from '@/utils/categories'

// Stands for a colour from the file that isn't in the shop, so its <select> can show it.
const UNKNOWN = '?'

// Edits one row of an Excel import. `row` comes from checkRows() in utils/productImport,
// so it carries its own error messages; `onChange` receives only the changed values.
export default function ImportRowEditor({ row, brands, categories, colors, onChange }) {
  const { errors, typed } = row
  const id = (field) => `row-${row.line}-${field}`
  const text = (field) => ({ id: id(field), value: row[field], onChange: (e) => onChange({ [field]: e.target.value }), 'aria-invalid': Boolean(errors[field]) })

  // Choosing or clearing a colour also settles the name the file had there.
  const setColor = (slot, value) =>
    onChange({
      color_ids: row.color_ids.map((c, i) => (i === slot ? value : c)),
      typed: { ...typed, colors: typed.colors.map((c, i) => (i === slot ? '' : c)) },
    })

  return (
    <div className="grid gap-3 border-t border-border bg-surface-muted/50 p-4 sm:grid-cols-2 xl:grid-cols-4">
      <Field label="Name" htmlFor={id('name')} error={errors.name} className="sm:col-span-2">
        <TextInput {...text('name')} />
      </Field>
      <Field label="Brand" htmlFor={id('brand_id')} error={errors.brand_id}>
        <Select {...text('brand_id')}>
          <option value="">Choose a brand</option>
          {brands.map((b) => (
            <option key={b.id} value={b.id}>
              {b.name}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Category" htmlFor={id('category_id')} error={errors.category_id} hint={categoryHint(categories, row.category_id)}>
        <Select {...text('category_id')}>
          <option value="">Choose a category</option>
          <CategoryOptions categories={categories} />
        </Select>
      </Field>
      <Field label="Price (KES)" htmlFor={id('price')} error={errors.price}>
        <TextInput {...text('price')} inputMode="decimal" />
      </Field>
      <Field label="Old price (optional)" htmlFor={id('old_price')} error={errors.old_price}>
        <TextInput {...text('old_price')} inputMode="decimal" />
      </Field>
      <Field label="In stock" htmlFor={id('in_stock')} error={errors.in_stock}>
        <Select {...text('in_stock')}>
          {!row.in_stock && <option value="">Choose</option>}
          <option value="yes">Yes</option>
          <option value="no">No</option>
        </Select>
      </Field>
      <Field label="Warranty (optional)" htmlFor={id('warranty')}>
        <TextInput {...text('warranty')} placeholder="e.g. 12 months" />
      </Field>
      <Field label="Colours (optional)" error={errors.color_ids} className="sm:col-span-2 xl:col-span-4">
        <div className="grid gap-2 sm:grid-cols-3">
          {row.color_ids.map((colorId, slot) => {
            const unknown = Boolean(typed.colors[slot] && !colorId)
            return (
              <Select
                key={slot}
                value={unknown ? UNKNOWN : colorId}
                onChange={(e) => setColor(slot, e.target.value)}
                aria-label={`Colour ${slot + 1}`}
                aria-invalid={unknown}
              >
                {unknown && (
                  <option value={UNKNOWN} disabled>
                    “{typed.colors[slot]}” (not in the shop)
                  </option>
                )}
                <option value="">No colour</option>
                {colors.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </Select>
            )
          })}
        </div>
      </Field>
      <Field label="Description (optional)" htmlFor={id('description')} className="sm:col-span-2 xl:col-span-4">
        <TextArea {...text('description')} />
      </Field>
    </div>
  )
}
