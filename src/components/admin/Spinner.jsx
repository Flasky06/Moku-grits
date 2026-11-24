import { LoaderCircle } from 'lucide-react'

export default function Spinner({ className = 'size-6' }) {
  return <LoaderCircle className={`animate-spin text-ink-subtle ${className}`} aria-label="Loading" />
}
