import { useEffect, useState } from 'react'
import { ExternalLink, PlayCircle, X } from 'lucide-react'
import { parseVideo } from '@/utils/video'

function VideoModal({ video, title, onClose }) {
  useEffect(() => {
    document.body.style.overflow = 'hidden'
    const onKey = (e) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = ''
      document.removeEventListener('keydown', onKey)
    }
  }, [onClose])

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`${title} video`}
        onClick={(e) => e.stopPropagation()}
        className={`relative w-full ${video.vertical ? 'max-w-[min(24rem,calc((100dvh-8rem)*9/16))]' : 'max-w-4xl'}`}
      >
        <div className="mb-3 flex items-center justify-between gap-3 text-white">
          <a href={video.url} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 text-sm font-medium text-white/80 hover:text-white">
            Open on {video.label} <ExternalLink className="size-3.5" />
          </a>
          <button type="button" onClick={onClose} aria-label="Close video" className="flex size-10 items-center justify-center rounded-full bg-white/10 hover:bg-white/20">
            <X className="size-5" />
          </button>
        </div>
        <div className={`overflow-hidden rounded-2xl bg-black ${video.vertical ? 'aspect-[9/16]' : 'aspect-video'}`}>
          <iframe
            src={video.embedUrl}
            title={`${title} video`}
            className="size-full"
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
          />
        </div>
      </div>
    </div>
  )
}

// "Watch video" button. Embeddable links (YouTube, TikTok, Instagram) play in a pop-up;
// anything else opens on the original site. The embed only loads when tapped.
export default function ProductVideo({ url, title, className = '' }) {
  const [open, setOpen] = useState(false)
  const video = parseVideo(url)
  if (!video) return null

  const classes = `inline-flex h-10 items-center gap-2 rounded-full border border-brand/30 bg-brand-soft px-4 text-sm font-semibold text-brand transition hover:border-brand ${className}`
  const label = (
    <>
      <PlayCircle className="size-5" aria-hidden="true" />
      Watch it in use{video.platform !== 'other' && <span className="font-normal opacity-75">· {video.label}</span>}
    </>
  )

  if (!video.embedUrl) {
    return (
      <a href={video.url} target="_blank" rel="noreferrer" className={classes}>
        {label}
      </a>
    )
  }

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={classes}>
        {label}
      </button>
      {open && <VideoModal video={video} title={title} onClose={() => setOpen(false)} />}
    </>
  )
}
