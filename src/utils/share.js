// Uses the native share sheet where available, otherwise copies the link.
// Returns 'shared', 'copied' or 'failed' so the caller can give feedback.
export async function shareLink({ title, url }) {
  if (navigator.share) {
    try {
      await navigator.share({ title, url })
      return 'shared'
    } catch (err) {
      if (err?.name === 'AbortError') return 'failed'
    }
  }
  try {
    await navigator.clipboard.writeText(url)
    return 'copied'
  } catch {
    return 'failed'
  }
}
