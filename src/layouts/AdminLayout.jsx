import { useCallback, useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { Menu } from 'lucide-react'
import IdleSignOut from '@/components/admin/IdleSignOut'
import Logo from '@/components/ui/Logo'
import Drawer from '@/components/ui/Drawer'
import { isSupabaseConfigured } from '@/config/env'
import { storeInfo } from '@/config/store'
import { useAuth } from '@/context/AuthContext'
import { ROLES } from '@/services/authService'

// `roles`: who sees the link. Matches the route guards in App.jsx.
const navItems = [
  { to: '/admin', label: 'Dashboard', end: true, roles: ['admin', 'staff'] },
  { to: '/admin/products', label: 'Products', roles: ['admin', 'staff'] },
  { to: '/admin/categories', label: 'Categories', roles: ['admin', 'staff'] },
  { to: '/admin/brands', label: 'Brands', roles: ['admin', 'staff'] },
  { to: '/admin/colors', label: 'Colours', roles: ['admin', 'staff'] },
  { to: '/admin/variations', label: 'Variations', roles: ['admin', 'staff'] },
  { to: '/admin/users', label: 'Team', roles: ['admin'] },
]

// Text only. Rows are short enough on computers for the whole menu to fit a small laptop
// without its own scrollbar, and taller on touch screens.
const rowClass = 'block rounded-lg px-3 py-2.5 text-sm font-medium transition lg:py-2 lg:pointer-coarse:py-2.5'

// `inDrawer`: the phone drawer already shows its own header, so skip the logo row there.
function Sidebar({ onNavigate, inDrawer = false }) {
  const { profile, role, signOut } = useAuth()
  const displayName = profile?.full_name || profile?.username

  return (
    <div className="flex h-full flex-col">
      {!inDrawer && (
        <>
          <div className="brand-stripe h-1 shrink-0" aria-hidden="true" />
          <Link to="/admin" onClick={onNavigate} className="flex h-16 shrink-0 items-center border-b border-border px-4">
            <Logo className="h-9" />
          </Link>
        </>
      )}

      <nav className="flex-1 space-y-0.5 overflow-y-auto p-2" aria-label="Admin">
        {navItems
          .filter((item) => item.roles.includes(role))
          .map(({ to, label, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              onClick={onNavigate}
              className={({ isActive }) =>
                `relative ${rowClass} ${
                  isActive
                    ? 'bg-brand-soft font-semibold text-brand before:absolute before:inset-y-2 before:left-0 before:w-1 before:rounded-full before:bg-brand'
                    : 'text-ink-muted hover:bg-surface-raised hover:text-ink'
                }`
              }
            >
              {label}
            </NavLink>
          ))}
      </nav>

      <div className="space-y-0.5 border-t border-border p-2">
        <p className="px-3 py-2">
          <span className="block truncate text-sm font-medium">{displayName}</span>
          <span className="block truncate text-xs text-ink-subtle">
            {ROLES[role]?.label}
            {!isSupabaseConfigured && ' · Demo'}
          </span>
        </p>
        <a
          href="/"
          target="_blank"
          rel="noreferrer"
          className={`${rowClass} text-ink-muted hover:bg-surface-raised hover:text-ink`}
        >
          View store
        </a>
        <button type="button" onClick={signOut} className={`${rowClass} w-full text-left text-ink-muted hover:bg-surface-raised hover:text-ink`}>
          Sign out
        </button>
      </div>
    </div>
  )
}

export default function AdminLayout() {
  const { pathname } = useLocation()
  const [drawerOpen, setDrawerOpen] = useState(false)
  const closeDrawer = useCallback(() => setDrawerOpen(false), [])

  // Close the drawer when the page changes (e.g. browser back), during render.
  const [lastPath, setLastPath] = useState(pathname)
  if (pathname !== lastPath) {
    setLastPath(pathname)
    setDrawerOpen(false)
  }

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  return (
    <IdleSignOut>
      <div className="theme-admin min-h-dvh bg-surface-muted text-ink">
        <aside className="fixed inset-y-0 left-0 z-30 hidden w-44 border-r border-border bg-surface lg:block">
          <Sidebar />
        </aside>

        {/* Mobile top bar + drawer */}
        <header className="sticky top-0 z-30 border-b border-border bg-surface lg:hidden">
          <div className="brand-stripe h-1" aria-hidden="true" />
          <div className="flex h-14 items-center justify-between px-4">
          <Link to="/admin" aria-label={`${storeInfo.name} admin`}>
            <Logo className="h-9" />
          </Link>
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-label="Open menu"
            className="flex size-10 items-center justify-center rounded-lg hover:bg-surface-raised"
          >
            <Menu className="size-5" />
          </button>
          </div>
        </header>
        {drawerOpen && (
          <Drawer title="Menu" onClose={closeDrawer} className="lg:hidden">
            <Sidebar onNavigate={closeDrawer} inDrawer />
          </Drawer>
        )}

        <main className="lg:pl-44">
          <div className="mx-auto max-w-6xl px-4 py-5 sm:px-6 2xl:max-w-7xl">
            <Outlet />
          </div>
        </main>
      </div>
    </IdleSignOut>
  )
}
