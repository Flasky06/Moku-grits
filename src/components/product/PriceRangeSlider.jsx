import { useState } from 'react'
import { formatPrice } from '@/utils/format'

// Dual-handle price slider. Updates the label while dragging and commits on release,
// so results don't reload on every pixel. Follows outside changes (e.g. "Clear all")
// without remounting, so keyboard focus stays on the handle.
export default function PriceRangeSlider({ bounds, value, onCommit }) {
  const { min: lo, max: hi } = bounds
  const step = hi - lo > 20000 ? 500 : 100
  const [from, setFrom] = useState(value.min ?? lo)
  const [to, setTo] = useState(value.max ?? hi)

  // Follow outside changes to the range or the applied filter, during render.
  const valueKey = `${lo}|${hi}|${value.min}|${value.max}`
  const [syncedKey, setSyncedKey] = useState(valueKey)
  if (valueKey !== syncedKey) {
    setSyncedKey(valueKey)
    setFrom(Math.max(lo, value.min ?? lo))
    setTo(Math.min(hi, value.max ?? hi))
  }

  const span = Math.max(1, hi - lo)
  const left = ((from - lo) / span) * 100
  const right = 100 - ((to - lo) / span) * 100
  const isFullRange = from <= lo && to >= hi

  function commit() {
    onCommit(from <= lo ? null : from, to >= hi ? null : to)
  }

  const commitProps = { onPointerUp: commit, onKeyUp: commit, onTouchEnd: commit }

  if (hi <= lo) return <p className="text-sm text-ink-subtle">Not enough products to filter by price.</p>

  return (
    <div>
      <div className="relative h-6">
        <div className="absolute inset-x-0 top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-surface-raised" />
        <div className="absolute top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-brand" style={{ left: `${left}%`, right: `${right}%` }} />
        <input
          type="range"
          className="dual-range"
          min={lo}
          max={hi}
          step={step}
          value={from}
          onChange={(e) => setFrom(Math.min(Number(e.target.value), to - step))}
          aria-label="Minimum price"
          aria-valuetext={formatPrice(from)}
          {...commitProps}
        />
        <input
          type="range"
          className="dual-range"
          min={lo}
          max={hi}
          step={step}
          value={to}
          onChange={(e) => setTo(Math.max(Number(e.target.value), from + step))}
          aria-label="Maximum price"
          aria-valuetext={formatPrice(to)}
          {...commitProps}
        />
      </div>

      <div className="mt-3 flex items-center justify-between gap-2 text-sm">
        <p className="text-ink-muted">
          <span className="font-semibold text-ink tabular-nums">{formatPrice(from)}</span>
          <span className="mx-1.5">–</span>
          <span className="font-semibold text-ink tabular-nums">{formatPrice(to)}</span>
        </p>
        {!isFullRange && (
          <button
            type="button"
            onClick={() => {
              setFrom(lo)
              setTo(hi)
              onCommit(null, null)
            }}
            className="text-xs font-semibold text-ink-muted hover:text-ink"
          >
            Reset
          </button>
        )}
      </div>
    </div>
  )
}
