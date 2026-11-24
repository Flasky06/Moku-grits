// Recognises product video links and builds embed URLs where the platform allows it.
// Returns null for empty or invalid input.

const PLATFORM_LABELS = {
  youtube: 'YouTube',
  tiktok: 'TikTok',
  instagram: 'Instagram',
  facebook: 'Facebook',
  other: 'video',
}

export function isValidVideoUrl(value) {
  try {
    const url = new URL(value)
    return url.protocol === 'https:' || url.protocol === 'http:'
  } catch {
    return false
  }
}

function youtubeId(url) {
  const host = url.hostname.replace(/^www\.|^m\./, '')
  if (host === 'youtu.be') return url.pathname.slice(1).split('/')[0]
  if (host !== 'youtube.com' && host !== 'youtube-nocookie.com') return null
  if (url.searchParams.get('v')) return url.searchParams.get('v')
  const match = url.pathname.match(/^\/(?:shorts|embed|live)\/([\w-]+)/)
  return match?.[1] ?? null
}

/**
 * @returns {{ platform: string, label: string, url: string, embedUrl: string|null, vertical: boolean } | null}
 */
export function parseVideo(value) {
  if (!value || !isValidVideoUrl(value)) return null
  const url = new URL(value)
  const host = url.hostname.replace(/^www\.|^m\./, '')
  const base = { url: url.href, embedUrl: null, vertical: false }

  if (host.endsWith('youtube.com') || host === 'youtu.be' || host.endsWith('youtube-nocookie.com')) {
    const id = youtubeId(url)
    return {
      ...base,
      platform: 'youtube',
      label: PLATFORM_LABELS.youtube,
      embedUrl: id ? `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&playsinline=1` : null,
      vertical: url.pathname.startsWith('/shorts/'),
    }
  }

  if (host.endsWith('tiktok.com')) {
    // Full links contain /video/<id>; short vm.tiktok.com links can only be opened, not embedded.
    const id = url.pathname.match(/\/video\/(\d+)/)?.[1]
    return { ...base, platform: 'tiktok', label: PLATFORM_LABELS.tiktok, embedUrl: id ? `https://www.tiktok.com/embed/v2/${id}` : null, vertical: true }
  }

  if (host.endsWith('instagram.com')) {
    const match = url.pathname.match(/^\/(p|reel|reels|tv)\/([\w-]+)/)
    const kind = match?.[1] === 'reels' ? 'reel' : match?.[1]
    return {
      ...base,
      platform: 'instagram',
      label: PLATFORM_LABELS.instagram,
      embedUrl: match ? `https://www.instagram.com/${kind}/${match[2]}/embed` : null,
      vertical: true,
    }
  }

  if (host.endsWith('facebook.com') || host === 'fb.watch') {
    return { ...base, platform: 'facebook', label: PLATFORM_LABELS.facebook }
  }

  return { ...base, platform: 'other', label: PLATFORM_LABELS.other }
}
