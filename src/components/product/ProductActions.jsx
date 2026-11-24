import { useState } from 'react'
import { Check, Share2 } from 'lucide-react'
import { shareLink } from '@/utils/share'
import { productUrl } from '@/utils/whatsapp'

// Share button for the product page (native share sheet, or copies the link).
export default function ProductActions({ product, className = '' }) {
  const [copied, setCopied] = useState(false)

  async function handleShare() {
    const result = await shareLink({ title: product.name, url: productUrl(product) })
    if (result === 'copied') {
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    }
  }

  return (
    <div className={`flex gap-2 ${className}`}>
      <button
        type="button"
        onClick={handleShare}
        aria-label={copied ? 'Link copied' : `Share ${product.name}`}
        title={copied ? 'Link copied' : 'Share'}
        className="flex size-9 items-center justify-center rounded-full bg-surface/95 text-ink-muted shadow-card transition hover:scale-105 hover:text-ink"
      >
        {copied ? <Check className="size-4 text-brand" /> : <Share2 className="size-4" />}
      </button>
    </div>
  )
}
