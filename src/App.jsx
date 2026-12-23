import { lazy, Suspense } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import LoadError from '@/components/ui/LoadError'
import { AuthProvider } from '@/context/AuthContext'
import StoreLayout from '@/layouts/StoreLayout'
import CataloguePage from '@/pages/store/CataloguePage'
import ProductDetailPage from '@/pages/store/ProductDetailPage'
import AboutPage from '@/pages/store/AboutPage'
import ContactPage from '@/pages/store/ContactPage'
import HowToOrderPage from '@/pages/store/HowToOrderPage'
import NotFoundPage from '@/pages/NotFoundPage'

// Admin is code-split so customers never download it.
const RequireRole = lazy(() => import('@/components/admin/RequireRole'))
const AdminLayout = lazy(() => import('@/layouts/AdminLayout'))
const AdminLoginPage = lazy(() => import('@/pages/admin/AdminLoginPage'))
const AdminDashboardPage = lazy(() => import('@/pages/admin/AdminDashboardPage'))
const AdminProductsPage = lazy(() => import('@/pages/admin/AdminProductsPage'))
const AdminProductFormPage = lazy(() => import('@/pages/admin/AdminProductFormPage'))
const AdminArrangeProductsPage = lazy(() => import('@/pages/admin/AdminArrangeProductsPage'))
const AdminImportPage = lazy(() => import('@/pages/admin/AdminImportPage'))
const AdminPhotosPage = lazy(() => import('@/pages/admin/AdminPhotosPage'))
const AdminCategoriesPage = lazy(() => import('@/pages/admin/AdminCategoriesPage'))
const AdminBrandsPage = lazy(() => import('@/pages/admin/AdminBrandsPage'))
const AdminColorsPage = lazy(() => import('@/pages/admin/AdminColorsPage'))
const AdminVariationsPage = lazy(() => import('@/pages/admin/AdminVariationsPage'))
const AdminUsersPage = lazy(() => import('@/pages/admin/AdminUsersPage'))

export default function App() {
  return (
    <LoadError>
      <BrowserRouter>
        <AuthProvider>
          <Suspense fallback={null}>
            <Routes>
              <Route element={<StoreLayout />}>
                <Route index element={<CataloguePage />} />
                <Route path="products/:slug" element={<ProductDetailPage />} />
                <Route path="about" element={<AboutPage />} />
                <Route path="contact" element={<ContactPage />} />
                <Route path="how-to-order" element={<HowToOrderPage />} />
                <Route path="*" element={<NotFoundPage />} />
              </Route>

              <Route path="admin/login" element={<AdminLoginPage />} />
              {/* Admin only: team. Staff can add categories, brands and colours; the pages hide rename and delete. */}
              <Route path="admin" element={<RequireRole allow={['admin', 'staff']} />}>
                <Route element={<AdminLayout />}>
                  <Route index element={<AdminDashboardPage />} />
                  <Route path="products" element={<AdminProductsPage />} />
                  <Route path="products/new" element={<AdminProductFormPage />} />
                  <Route path="products/arrange" element={<AdminArrangeProductsPage />} />
                  <Route path="products/import" element={<AdminImportPage />} />
                  <Route path="products/photos" element={<AdminPhotosPage />} />
                  <Route path="products/:id" element={<AdminProductFormPage />} />
                  <Route path="categories" element={<AdminCategoriesPage />} />
                  <Route path="brands" element={<AdminBrandsPage />} />
                  <Route path="colors" element={<AdminColorsPage />} />
                  <Route path="variations" element={<AdminVariationsPage />} />
                  <Route element={<RequireRole allow={['admin']} />}>
                    <Route path="users" element={<AdminUsersPage />} />
                  </Route>
                </Route>
              </Route>
            </Routes>
          </Suspense>
        </AuthProvider>
      </BrowserRouter>
    </LoadError>
  )
}
