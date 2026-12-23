import { Component } from 'react'

// Shown instead of a white page when something can't load or crashes.
// A missing file during an update also reloads by itself (see the script in index.html).
export default class LoadError extends Component {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  render() {
    if (!this.state.failed) return this.props.children
    return (
      <div role="alert" className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-surface p-6 text-center text-ink">
        <p className="text-lg font-semibold">This page didn’t load</p>
        <p className="text-sm text-ink-muted">Please check your internet and try again.</p>
        <button type="button" onClick={() => window.location.reload()} className="h-11 rounded-xl bg-brand px-6 font-semibold text-white hover:bg-brand-hover">
          Try again
        </button>
      </div>
    )
  }
}
