import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import { ChevronDown, ChevronLeft, ChevronRight, Menu, Phone, Truck } from 'lucide-react'
import HeaderSearch from '@/components/layout/HeaderSearch'
import OpenStatus from '@/components/layout/OpenStatus'
import Container from '@/components/ui/Container'
import Drawer from '@/components/ui/Drawer'
import Logo from '@/components/ui/Logo'
import WhatsAppIcon from '@/components/ui/WhatsAppIcon'
import { storeInfo } from '@/config/store'
import { useCategories, useFilledCategoryIds, useProducts } from '@/hooks/useCatalogue'
import { buildCategoryTree, findBySlug, topLevel, withDescendants } from '@/utils/categories'
import { accentAt } from '@/utils/accents'
import { generalEnquiryLink } from '@/utils/whatsapp'

function HomeLink() {
  return (
    <Link to="/" className="flex shrink-0 items-center" aria-label={`${storeInfo.name} home`}>
      <Logo className="h-10 md:h-12 lg:h-13" />
    </Link>
  )
}

// Slim bar at the very top: the delivery promise, and on larger screens whether the shop is open.
function TopBar() {
  return (
    <div className="bg-brand-deep text-white">
      <Container className="flex h-8 items-center justify-center gap-6 text-xs font-medium sm:justify-between">
        <p className="flex items-center gap-2">
          <Truck className="size-4 text-gold" aria-hidden="true" /> {storeInfo.delivery[0].text}
        </p>
        <div className="hidden sm:block">
          <OpenStatus tone="dark" />
        </div>
      </Container>
    </div>
  )
}

const DRIFT_SPEED = 15 // pixels a second

// Slowly moves a sideways-scrolling row to its end and back, so people see there is more.
// Stops while someone points at it, touches it or tabs through it, so links are easy to
// hit, and never moves for people who ask their device for less motion.
function useSlowDrift(scrollerRef, enabled) {
  useEffect(() => {
    const el = scrollerRef.current
    if (!el || !enabled || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const area = el.closest('nav') ?? el
    let frame
    let last = performance.now()
    let waitUntil = last + 2000
    let position = el.scrollLeft
    let direction = 1
    let pointing = false
    let tabbing = false

    function step(now) {
      const seconds = Math.min(now - last, 50) / 1000
      last = now
      const end = el.scrollWidth - el.clientWidth
      if (pointing || tabbing || now < waitUntil || end < 8) {
        position = el.scrollLeft
      } else {
        if (Math.abs(el.scrollLeft - position) > 2) position = el.scrollLeft // moved by hand
        position = Math.min(end, Math.max(0, position + direction * DRIFT_SPEED * seconds))
        el.scrollLeft = position
        if (position === (direction > 0 ? end : 0)) {
          direction = -direction
          waitUntil = now + 2000
        }
      }
      frame = requestAnimationFrame(step)
    }

    const onEnter = () => (pointing = true)
    const onLeave = (e) => {
      pointing = false
      // After a swipe, let the row settle and give time to read it.
      waitUntil = performance.now() + (e.pointerType === 'mouse' ? 1500 : 4000)
    }
    const onFocus = (e) => (tabbing = e.target.matches(':focus-visible'))
    const onBlur = () => (tabbing = false)
    area.addEventListener('pointerenter', onEnter)
    area.addEventListener('pointerleave', onLeave)
    area.addEventListener('focusin', onFocus)
    area.addEventListener('focusout', onBlur)
    frame = requestAnimationFrame(step)
    return () => {
      cancelAnimationFrame(frame)
      area.removeEventListener('pointerenter', onEnter)
      area.removeEventListener('pointerleave', onLeave)
      area.removeEventListener('focusin', onFocus)
      area.removeEventListener('focusout', onBlur)
    }
  }, [scrollerRef, enabled])
}

// Category links under the header. Scrolls sideways when there are many categories:
// edges fade and (on larger screens) arrow buttons appear only where more links are hidden.
function CategoryNav() {
  const { categories } = useCategories()
  const { pathname } = useLocation()
  const [params] = useSearchParams()
  const selected = pathname === '/' ? findBySlug(categories, params.get('category') ?? '') : null
  const current = pathname !== '/' ? null : !selected ? '' : selected.parent_id ? categories.find((c) => c.id === selected.parent_id)?.slug : selected.slug
  // The row shows groups; browsing a subcategory highlights its group. Groups with no products
  // are left out, except the one being browsed. If that check fails, all of them show.
  const { filledIds, loading } = useFilledCategoryIds()
  const hasProducts = (group) => !filledIds || withDescendants(categories, group.id).some((id) => filledIds.includes(id))
  const groups = loading ? [] : topLevel(categories).filter((g) => g.slug === current || hasProducts(g))
  const scrollerRef = useRef(null)
  const [edges, setEdges] = useState({ left: false, right: false })
  const [width, setWidth] = useState(0)

  const updateEdges = useCallback(() => {
    const el = scrollerRef.current
    if (!el) return
    const left = el.scrollLeft > 4
    const right = el.scrollLeft + el.clientWidth < el.scrollWidth - 4
    setEdges((now) => (now.left === left && now.right === right ? now : { left, right }))
  }, [])

  // The row can mount before it has a size (e.g. while a lazy route loads), so track its width.
  useEffect(() => {
    const el = scrollerRef.current
    if (!el) return
    const observer = new ResizeObserver(() => {
      setWidth(el.clientWidth)
      updateEdges()
    })
    observer.observe(el)
    return () => observer.disconnect()
  }, [updateEdges])

  // Bring the active category into view (e.g. after picking one from the footer).
  // Scrolls only the row itself; scrollIntoView would also move the page.
  useEffect(() => {
    const el = scrollerRef.current
    const active = el?.querySelector('[aria-current="page"]')
    if (!el || !width) return
    if (active) {
      const start = active.offsetLeft - el.offsetLeft
      const fullyVisible = start >= el.scrollLeft && start + active.offsetWidth <= el.scrollLeft + width
      if (!fullyVisible) el.scrollLeft = start - (width - active.offsetWidth) / 2
    }
    updateEdges()
  }, [current, groups.length, width, updateEdges])

  // Inside a category the row stays still, so the highlighted one stays in view.
  useSlowDrift(scrollerRef, !current)

  const scrollBy = (dir) => scrollerRef.current?.scrollBy({ left: dir * 320, behavior: 'smooth' })

  const link = (active) =>
    `relative shrink-0 py-3 text-sm font-medium whitespace-nowrap transition ${
      active ? 'text-white after:absolute after:inset-x-0 after:bottom-0 after:h-[3px] after:rounded-full after:bg-highlight' : 'text-white/90 hover:text-white'
    }`

  const fade = `${edges.right ? 'mask-r-from-85%' : ''} ${edges.left ? 'mask-l-from-85%' : ''}`
  const arrow =
    'absolute top-1/2 z-10 hidden size-8 -translate-y-1/2 items-center justify-center rounded-full bg-white text-brand hover:bg-brand-soft md:flex'

  return (
    <nav aria-label="Categories" className="bg-brand">
      <Container className="relative">
        {edges.left && (
          <button type="button" onClick={() => scrollBy(-1)} aria-label="Scroll categories left" className={`${arrow} left-2`}>
            <ChevronLeft className="size-4" />
          </button>
        )}
        <div ref={scrollerRef} onScroll={updateEdges} className={`scrollbar-none flex gap-6 overflow-x-auto [overflow-anchor:none] ${fade}`}>
          <Link to="/" className={link(current === '')} aria-current={current === '' ? 'page' : undefined}>
            All products
          </Link>
          {groups.map((c) => (
            <Link key={c.id} to={`/?category=${c.slug}`} className={link(current === c.slug)} aria-current={current === c.slug ? 'page' : undefined}>
              {c.name}
            </Link>
          ))}
        </div>
        {edges.right && (
          <button type="button" onClick={() => scrollBy(1)} aria-label="Scroll categories right" className={`${arrow} right-2`}>
            <ChevronRight className="size-4" />
          </button>
        )}
      </Container>
    </nav>
  )
}

// Phone menu: groups expand (one at a time) to their subcategories, then contact options.
// Opens on the group being browsed and highlights the current page. Empty subcategories
// are hidden so every link leads to products.
function MobileMenu({ onClose }) {
  const { categories } = useCategories()
  const { products } = useProducts()
  const { pathname } = useLocation()
  const [params] = useSearchParams()

  const counts = {}
  for (const p of products) counts[p.category_id] = (counts[p.category_id] ?? 0) + 1
  const tree = buildCategoryTree(categories)
    .map((group) => ({ ...group, children: group.children.filter((c) => counts[c.id]) }))
    .filter((group) => group.children.length || counts[group.id])

  const onShop = pathname === '/'
  const currentSlug = onShop ? (params.get('category') ?? '') : null
  const current = currentSlug ? findBySlug(categories, currentSlug) : null
  const currentGroupId = current?.parent_id ?? current?.id

  const rowClass = (active) =>
    `flex items-center justify-between rounded-xl px-3 py-3 text-sm font-medium ${active ? 'bg-brand-soft text-brand' : 'text-ink hover:bg-surface-muted'}`
  const subClass = (active) =>
    `flex items-center justify-between rounded-lg px-3 py-2 text-sm ${active ? 'bg-brand-soft font-semibold text-brand' : 'text-ink-muted hover:bg-surface-muted hover:text-ink'}`

  return (
    <Drawer
      title="Menu"
      side="right"
      onClose={onClose}
      className="md:hidden"
      footer={
        <div className="space-y-2">
          <a
            href={generalEnquiryLink()}
            target="_blank"
            rel="noreferrer"
            className="flex h-12 items-center justify-center gap-2 rounded-xl bg-brand font-semibold text-white hover:bg-brand-hover"
          >
            <WhatsAppIcon className="size-6" /> Chat on WhatsApp
          </a>
          {storeInfo.phones.map((p) => (
            <a key={p.href} href={p.href} className="flex h-12 items-center justify-center gap-2 rounded-xl border border-border-strong font-semibold">
              <Phone className="size-4" /> Call {p.display}
            </a>
          ))}
        </div>
      }
    >
      <nav className="space-y-1 p-3">
        <Link to="/" onClick={onClose} className={rowClass(onShop && !currentSlug && !params.get('q'))}>
          Shop all products
        </Link>
        <p className="px-3 pt-3 pb-1 text-xs font-semibold tracking-wider text-ink-subtle uppercase">Categories</p>
        {tree.map((group, i) => (
          // Same `name` makes the groups an accordion: opening one closes the others.
          <details key={group.id} name="menu-categories" open={group.id === currentGroupId} className="group/cat">
            <summary
              className={`flex cursor-pointer list-none items-center justify-between rounded-xl px-3 py-3 text-sm font-medium hover:bg-surface-muted [&::-webkit-details-marker]:hidden ${
                group.id === currentGroupId ? 'text-brand' : ''
              }`}
            >
              <span className="flex items-center gap-2.5">
                <span className={`size-2.5 rounded-full ring-2 ring-white ${accentAt(i).bright}`} aria-hidden="true" />
                {group.name}
              </span>
              <ChevronDown className="size-4 text-ink-subtle transition group-open/cat:rotate-180" aria-hidden="true" />
            </summary>
            <div className="mb-1 ml-3 space-y-0.5 border-l border-border pl-2">
              <Link
                to={`/?category=${group.slug}`}
                onClick={onClose}
                aria-current={currentSlug === group.slug ? 'page' : undefined}
                className={subClass(currentSlug === group.slug)}
              >
                All {group.name}
              </Link>
              {group.children.map((c) => (
                <Link
                  key={c.id}
                  to={`/?category=${c.slug}`}
                  onClick={onClose}
                  aria-current={currentSlug === c.slug ? 'page' : undefined}
                  className={subClass(currentSlug === c.slug)}
                >
                  {c.name}
                  <span className="text-xs text-ink-subtle tabular-nums">{counts[c.id]}</span>
                </Link>
              ))}
            </div>
          </details>
        ))}
      </nav>
    </Drawer>
  )
}

export default function SiteHeader() {
  const { pathname, search } = useLocation()
  const [menuOpen, setMenuOpen] = useState(false)

  // Close the menu when the page or filters change, during render.
  const location = pathname + search
  const [lastLocation, setLastLocation] = useState(location)
  if (location !== lastLocation) {
    setLastLocation(location)
    setMenuOpen(false)
  }

  // The stripe and top bar (2.25rem) scroll away. On phones the logo row (4rem) does too, so
  // only search and categories stay pinned. In rem, because very large screens scale up.
  return (
    <header className="sticky -top-[6.25rem] z-40 bg-surface shadow-[0_1px_0_var(--color-border)] md:-top-9">
      <div className="brand-stripe h-1" aria-hidden="true" />
      <TopBar />
      <Container className="flex h-16 items-center gap-4 md:h-[72px] md:gap-6 lg:h-20 lg:gap-10">
        <HomeLink />
        <HeaderSearch className="hidden flex-1 md:block" />
        <a href={storeInfo.phones[0].href} className="group hidden shrink-0 items-center gap-3 md:flex">
          <span className="flex size-10 items-center justify-center rounded-full bg-brand-soft text-brand transition group-hover:bg-brand group-hover:text-white">
            <Phone className="size-5" aria-hidden="true" />
          </span>
          <span className="leading-tight">
            <span className="block text-xs text-ink-muted">Need help? Call</span>
            <span className="block font-semibold whitespace-nowrap tabular-nums group-hover:text-brand">{storeInfo.phones[0].display}</span>
          </span>
        </a>
        <button
          type="button"
          onClick={() => setMenuOpen(true)}
          aria-label="Open menu"
          className="ml-auto flex size-10 items-center justify-center rounded-xl hover:bg-surface-muted md:hidden"
        >
          <Menu className="size-6" />
        </button>
      </Container>

      {/* Search stays visible on small screens too. */}
      <Container className="pb-3 md:hidden">
        <HeaderSearch />
      </Container>

      <CategoryNav />

      {menuOpen && <MobileMenu onClose={() => setMenuOpen(false)} />}
    </header>
  )
}
