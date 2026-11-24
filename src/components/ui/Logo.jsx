import { useState } from 'react'
import { Store } from 'lucide-react'
import { storeInfo } from '@/config/store'

// Logo files in public/brand/ (made from the originals in brand-source/):
//   full    logo.png         horizontal logo, transparent background
//   white   logo-white.png   horizontal logo with white lettering, for dark backgrounds
//   stacked logo-stacked.png mark above the name
//   mark    logo-mark.png    the coloured mark on its own, square
// If a file is missing, a simple icon + name is shown instead.
const SOURCES = {
  full: '/brand/logo.png',
  white: '/brand/logo-white.png',
  stacked: '/brand/logo-stacked.png',
  mark: '/brand/logo-mark.png',
}
const missing = new Set()

export default function Logo({ variant = 'full', className = 'h-9' }) {
  const src = SOURCES[variant]
  const [failed, setFailed] = useState(missing.has(src))

  if (failed) {
    return (
      <span className={`inline-flex items-center gap-2 ${className}`}>
        <span className="flex aspect-square h-full items-center justify-center rounded-xl bg-brand text-white">
          <Store className="size-1/2" aria-hidden="true" />
        </span>
        {variant !== 'mark' && (
          <span className={`text-lg font-bold tracking-tight ${variant === 'white' ? 'text-white' : 'text-brand'}`}>{storeInfo.name}</span>
        )}
      </span>
    )
  }

  return (
    <img
      src={src}
      alt={storeInfo.name}
      className={`w-auto ${className}`}
      onError={() => {
        missing.add(src)
        setFailed(true)
      }}
    />
  )
}
