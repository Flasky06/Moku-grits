import { useEffect } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import FeatureStrip from '@/components/layout/FeatureStrip'
import SiteFooter from '@/components/layout/SiteFooter'
import SiteHeader from '@/components/layout/SiteHeader'
import WhatsAppFloat from '@/components/layout/WhatsAppFloat'

export default function StoreLayout() {
  const { pathname } = useLocation()

  // Start each page at the top (filter changes on the shop keep their position).
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader />
      <main className="flex-1">
        <Outlet />
      </main>
      <FeatureStrip />
      <SiteFooter />
      <WhatsAppFloat />
    </div>
  )
}
