import { useEffect, useState } from 'react'
import { storeInfo } from '@/config/store'
import { openStatus } from '@/utils/openingHours'

// "Open now · closes 21:30" with a coloured dot. Rechecks every minute.
// tone="dark" for the blue footer, "light" for white pages.
export default function OpenStatus({ tone = 'light', className = '' }) {
  const [status, setStatus] = useState(() => openStatus(storeInfo.hours, storeInfo.closedDates))

  useEffect(() => {
    const timer = setInterval(() => setStatus(openStatus(storeInfo.hours, storeInfo.closedDates)), 60_000)
    return () => clearInterval(timer)
  }, [])

  // Dark: plain text on the footer. Light: a soft pill on white pages.
  const colours =
    tone === 'dark' ? 'text-white' : `rounded-full px-3 py-1 ${status.open ? 'bg-brand-soft text-brand' : 'bg-surface-muted text-ink-muted'}`

  return (
    <p className={`inline-flex items-center gap-2 text-xs font-semibold ${colours} ${className}`}>
      <span className={`size-2 rounded-full ${status.open ? 'bg-accent-teal animate-pulse' : 'bg-danger'}`} aria-hidden="true" />
      {status.text}
    </p>
  )
}
