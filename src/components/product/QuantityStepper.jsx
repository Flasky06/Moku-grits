import { Minus, Plus } from 'lucide-react'

export default function QuantityStepper({ value, onChange, max = 99, disabled = false }) {
  const button = 'flex size-11 items-center justify-center rounded-full hover:bg-surface-input disabled:opacity-40 disabled:hover:bg-transparent'

  return (
    <div className="inline-flex items-center rounded-full bg-surface-raised">
      <button type="button" className={button} onClick={() => onChange(value - 1)} disabled={disabled || value <= 1} aria-label="Decrease quantity">
        <Minus className="size-4" />
      </button>
      <span className="w-8 text-center text-sm font-semibold tabular-nums" aria-live="polite">
        {value}
      </span>
      <button type="button" className={button} onClick={() => onChange(value + 1)} disabled={disabled || value >= max} aria-label="Increase quantity">
        <Plus className="size-4" />
      </button>
    </div>
  )
}
