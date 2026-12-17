import { lazy, Suspense } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { AuthProvider } from '@/context/AuthContext'
import StoreLayout from '@/layouts/StoreLayout'
import CataloguePage from '@/pages/store/CataloguePage'
import ProductDetailPage from '@/pages/store/ProductDetailPage'
import NotFoundPage from '@/pages/NotFoundPage'

// Admin is code-split so customers never download it.
const RequireRole = lazy(() => import('@/components/admin/RequireRole'))
const AdminLayout = lazy(() => import('@/layouts/AdminLayout'))
const AdminLoginPage = lazy(() => import('@/pages/admin/AdminLoginPage'))
const AdminDashboardPage = lazy(() => import('@/pages/admin/AdminDashboardPage'))
const AdminProductsPage = lazy(() => import('@/pages/admin/AdminProductsPage'))
const AdminProductFormPage = lazy(() => import('@/pages/admin/AdminProductFormPage'))
const AdminArrangeProductsPage = lazy(() => import('@/pages/admin/AdminArrangeProductsPage'))
const AdminCategoriesPage = lazy(() => import('@/pages/admin/AdminCategoriesPage'))
const AdminBrandsPage = lazy(() => import('@/pages/admin/AdminBrandsPage'))
const AdminColorsPage = lazy(() => import('@/pages/admin/AdminColorsPage'))
const AdminUsersPage = lazy(() => import('@/pages/admin/AdminUsersPage'))

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Suspense fallback={null}>
          <Routes>
            <Route element={<StoreLayout />}>
              <Route index element={<CataloguePage />} />
              <Route path="products/:slug" element={<ProductDetailPage />} />
              <Route path="*" element={<NotFoundPage />} />
            </Route>

            <Route path="admin/login" element={<AdminLoginPage />} />
            {/* Admin and staff: dashboard and products. Admin only: categories, brands, colours and team. */}
            <Route path="admin" element={<RequireRole allow={['admin', 'staff']} />}>
              <Route element={<AdminLayout />}>
                <Route index element={<AdminDashboardPage />} />
                <Route path="products" element={<AdminProductsPage />} />
                <Route path="products/new" element={<AdminProductFormPage />} />
                <Route path="products/arrange" element={<AdminArrangeProductsPage />} />
                <Route path="products/:id" element={<AdminProductFormPage />} />
                <Route element={<RequireRole allow={['admin']} />}>
                  <Route path="categories" element={<AdminCategoriesPage />} />
                  <Route path="brands" element={<AdminBrandsPage />} />
                  <Route path="colors" element={<AdminColorsPage />} />
                  <Route path="users" element={<AdminUsersPage />} />
                </Route>
              </Route>
            </Route>
          </Routes>
        </Suspense>
      </AuthProvider>
    </BrowserRouter>
  )
}
