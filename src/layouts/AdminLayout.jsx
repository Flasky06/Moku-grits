import { useCallback, useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { ExternalLink, FolderTree, Layers, LayoutDashboard, LogOut, Menu, Package, Palette, Tag, Users } from 'lucide-react'
import Logo from '@/components/ui/Logo'
import Drawer from '@/components/ui/Drawer'
import { isSupabaseConfigured } from '@/config/env'
import { storeInfo } from '@/config/store'
import { useAuth } from '@/context/AuthContext'
import { ROLES } from '@/services/authService'

// `roles`: who sees the link. Matches the route guards in App.jsx.
// Grouped into sections; a section with no visible links (e.g. for staff) is hidden.
const navSections = [
  { title: null, items: [{ to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true, roles: ['admin', 'staff'] }] },
  {
    title: 'Catalogue',
    items: [
      { to: '/admin/products', label: 'Products', icon: Package, roles: ['admin', 'staff'] },
      { to: '/admin/categories', label: 'Categories', icon: FolderTree, roles: ['admin', 'staff'] },
      { to: '/admin/brands', label: 'Brands', icon: Tag, roles: ['admin', 'staff'] },
      { to: '/admin/colors', label: 'Colours', icon: Palette, roles: ['admin', 'staff'] },
      { to: '/admin/variations', label: 'Variations', icon: Layers, roles: ['admin', 'staff'] },
    ],
  },
  { title: 'Settings', items: [{ to: '/admin/users', label: 'Team', icon: Users, roles: ['admin'] }] },
]

// `inDrawer`: the phone drawer already shows its own header, so skip the logo row there.
function Sidebar({ onNavigate, inDrawer = false }) {
  const { profile, role, signOut } = useAuth()
  const displayName = profile?.full_name || profile?.username
  const initial = (displayName ?? 'A')[0].toUpperCase()

  return (
    <div className="flex h-full flex-col">
      {!inDrawer && (
        <>
          <div className="brand-stripe h-1 shrink-0" aria-hidden="true" />
          <Link to="/admin" onClick={onNavigate} className="flex h-20 shrink-0 items-center border-b border-border px-6">
            <Logo className="h-11" />
          </Link>
        </>
      )}

      <nav className="flex-1 space-y-5 overflow-y-auto p-4" aria-label="Admin">
        {navSections.map(({ title, items }) => {
          const visible = items.filter((item) => item.roles.includes(role))
          if (!visible.length) return null
          return (
            <div key={title ?? 'main'}>
              {title && <p className="mb-1.5 px-3 text-[11px] font-semibold tracking-widest text-ink-subtle uppercase">{title}</p>}
              <div className="space-y-1">
                {visible.map(({ to, label, icon: Icon, end }) => (
                  <NavLink
                    key={to}
                    to={to}
                    end={end}
                    onClick={onNavigate}
                    className={({ isActive }) =>
                      `relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                        isActive
                          ? 'bg-brand-soft font-semibold text-brand before:absolute before:inset-y-2 before:left-0 before:w-1 before:rounded-full before:bg-brand'
                          : 'text-ink-muted hover:bg-surface-raised hover:text-ink'
                      }`
                    }
                  >
                    <Icon className="size-[18px]" aria-hidden="true" />
                    {label}
                  </NavLink>
                ))}
              </div>
            </div>
          )
        })}
      </nav>

      <div className="space-y-3 border-t border-border p-4">
        <a
          href="/"
          target="_blank"
          rel="noreferrer"
          className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-ink-muted hover:bg-surface-raised hover:text-ink"
        >
          <ExternalLink className="size-[18px]" aria-hidden="true" />
          View store
        </a>
        <div className="flex items-center gap-3 rounded-2xl border border-border bg-surface p-3 shadow-card">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-brand text-sm font-semibold text-white">
            {initial}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-semibold">{displayName}</span>
            <span className="text-xs text-ink-subtle">
              {ROLES[role]?.label}
              {!isSupabaseConfigured && ' · Demo'}
            </span>
          </span>
          <button
            type="button"
            onClick={signOut}
            aria-label="Sign out"
            className="flex size-9 items-center justify-center rounded-lg text-ink-muted hover:bg-surface-raised hover:text-ink"
          >
            <LogOut className="size-4" />
          </button>
        </div>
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
    <div className="theme-admin min-h-dvh bg-surface-muted text-ink">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-border bg-surface lg:block">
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

      <main className="lg:pl-64">
        <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-10 lg:py-8">
          <Outlet />
        </div>
      </main>
    </div>
  )
}
