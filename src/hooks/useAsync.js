import { useCallback, useEffect, useState } from 'react'

// Runs an async loader whenever `deps` change and tracks loading/error state.
// Each result is tagged with the deps it was loaded for, so "loading" is simply
// "the latest result is for older deps" — no extra state updates while fetching.
// Stale calls are ignored, and `reload()` re-runs the loader while keeping the
// current data on screen.
export function useAsync(loader, deps) {
  const [version, setVersion] = useState(0)
  const key = JSON.stringify([...deps, version])
  const [result, setResult] = useState({ key: null, data: null, error: null })

  useEffect(() => {
    let active = true
    loader()
      .then((data) => active && setResult({ key, data, error: null }))
      .catch((error) => active && setResult({ key, data: null, error }))
    return () => {
      active = false
    }
    // `key` captures every dependency; the loader is recreated each render by callers.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])

  const reload = useCallback(() => setVersion((v) => v + 1), [])
  const current = result.key === key

  return { data: result.data, loading: !current, error: current ? result.error : null, reload }
}
