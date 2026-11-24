import { useState } from 'react'
import { ImageOff } from 'lucide-react'

export default function ProductImage({ src, alt, className = '', loading = 'lazy' }) {
  const [failed, setFailed] = useState(false)

  return (
    <div className={`relative overflow-hidden bg-white ${className}`}>
      {src && !failed ? (
        <img
          src={src}
          alt={alt}
          loading={loading}
          onError={() => setFailed(true)}
          className="size-full object-cover"
        />
      ) : (
        <div className="flex size-full items-center justify-center bg-surface-raised text-ink-subtle">
          <ImageOff className="size-8" aria-hidden="true" />
        </div>
      )}
    </div>
  )
}
