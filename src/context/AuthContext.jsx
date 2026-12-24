import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import * as authService from '@/services/authService'
import { markUsed } from '@/utils/idle'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)
  const [wasIdle, setWasIdle] = useState(false) // signed out for not being used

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

  const signIn = useCallback(
    async (credentials) => {
      markUsed() // before signing in, so an old time can't sign them straight out again
      await applySession(await authService.signIn(credentials))
      setWasIdle(false)
    },
    [applySession],
  )

  const signOut = useCallback(async () => {
    await authService.signOut()
    await applySession(null)
  }, [applySession])

  const signOutIdle = useCallback(async () => {
    setWasIdle(true)
    await applySession(null) // hide the Admin first; the rest may need the internet
    await authService.signOut({ thisDevice: true }).catch(() => {})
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
      signOutIdle,
      wasIdle,
    }
  }, [session, profile, loading, signIn, signOut, signOutIdle, wasIdle])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
