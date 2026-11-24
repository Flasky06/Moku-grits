import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { ArrowLeft, Eye, EyeOff, Info } from 'lucide-react'
import Button from '@/components/admin/Button'
import { Field, TextInput } from '@/components/admin/FormControls'
import Logo from '@/components/ui/Logo'
import { isSupabaseConfigured } from '@/config/env'
import { storeInfo } from '@/config/store'
import { useAuth } from '@/context/AuthContext'

export default function AdminLoginPage() {
  const { hasAccess, signIn } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const redirectTo = location.state?.from ?? '/admin'
  if (hasAccess) return <Navigate to={redirectTo} replace />

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      await signIn({ username, password })
      navigate(redirectTo, { replace: true })
    } catch (err) {
      setError(err.message)
      setSubmitting(false)
    }
  }

  return (
    <div className="theme-admin flex min-h-dvh flex-col items-center justify-center bg-surface-muted px-4 py-12 text-ink">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex flex-col items-center text-center">
          <Logo variant="stacked" className="h-32" />
          <h1 className="mt-5 text-xl font-semibold tracking-tight">{storeInfo.name} Admin</h1>
          <p className="mt-1 text-sm text-ink-muted">Sign in with the username and password from your admin</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 rounded-2xl border border-border bg-surface p-6 shadow-card">
          {!isSupabaseConfigured && (
            <p className="flex gap-2.5 rounded-xl bg-brand-soft p-3 text-sm text-brand">
              <Info className="mt-0.5 size-4 shrink-0" />
              <span>
                Demo mode (Supabase not connected). Try <strong>admin</strong> / <strong>admin1234</strong> or <strong>staff</strong> /{' '}
                <strong>staff1234</strong>.
              </span>
            </p>
          )}
          <Field label="Username" htmlFor="username">
            <TextInput
              id="username"
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
            />
          </Field>
          <Field label="Password" htmlFor="password">
            <div className="relative">
              <TextInput
                id="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="pr-11"
              />
              <button
                type="button"
                onClick={() => setShowPassword((s) => !s)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute top-1/2 right-1.5 flex size-8 -translate-y-1/2 items-center justify-center rounded-lg text-ink-subtle hover:text-ink"
              >
                {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              </button>
            </div>
          </Field>
          {error && (
            <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-danger">
              {error}
            </p>
          )}
          <Button type="submit" loading={submitting} className="w-full">
            Sign in
          </Button>
        </form>

        <p className="mt-4 text-center text-sm text-ink-muted">Forgot your password? Ask the store admin to reset it.</p>

        <Link to="/" className="mt-6 flex items-center justify-center gap-1.5 text-sm text-ink-muted hover:text-ink">
          <ArrowLeft className="size-4" /> Back to store
        </Link>
      </div>
    </div>
  )
}
