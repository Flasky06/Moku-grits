// Short message above a list or inside a pop-up. `tone`: 'error' (default) or 'success'.
export default function Notice({ tone = 'error', className = '', children }) {
  if (!children) return null
  return (
    <p
      role={tone === 'error' ? 'alert' : 'status'}
      className={`rounded-xl px-4 py-3 text-sm ${tone === 'error' ? 'bg-red-50 text-danger' : 'bg-brand-soft font-medium text-brand'} ${className}`}
    >
      {children}
    </p>
  )
}
