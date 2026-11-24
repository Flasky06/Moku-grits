import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import * as authService from '@/services/authService'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)

  // Load the session, then the matching team profile (role + active flag).
  const applySession = useCallback(async (next) => {
    setSession(next)
    setProfile(next?.user ? await authService.getProfile(next.user.id).catch(() => null) : null)
  }, [])

  useEffect(() => {
    let active = true
    authService
      .getSession()
      .then((s) => active && applySession(s))
      .catch(() => active && applySession(null))
      .finally(() => active && setLoading(false))

    const unsubscribe = authService.onAuthChange((s) => applySession(s))
    return () => {
      active = false
      unsubscribe()
    }
  }, [applySession])

  const signIn = useCallback(async (credentials) => applySession(await authService.signIn(credentials)), [applySession])

  const signOut = useCallback(async () => {
    await authService.signOut()
    await applySession(null)
  }, [applySession])

  const value = useMemo(() => {
    const hasAccess = authService.hasAccess(profile)
    return {
      user: session?.user ?? null,
      profile,
      role: hasAccess ? profile.role : null,
      hasAccess,
      isAdmin: hasAccess && profile.role === 'admin',
      loading,
      signIn,
      signOut,
    }
  }, [session, profile, loading, signIn, signOut])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
