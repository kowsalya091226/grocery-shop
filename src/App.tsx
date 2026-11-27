import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { CatalogProvider } from './context/CatalogContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Footer } from './components/Footer';
import { Navbar } from './components/Navbar';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import {
  CustomerLoginPage,
  CustomerRegisterPage,
  ShopOwnerLoginPage,
  ShopOwnerRegisterPage,
} from './pages/AuthPages';
import { ComparePricesPage } from './pages/ComparePricesPage';
import { CustomerDashboardPage } from './pages/CustomerDashboardPage';
import { HomePage } from './pages/HomePage';
import { NearbyShopsPage } from './pages/NearbyShopsPage';
import { ProductsPage } from './pages/ProductsPage';
import { ShopOwnerDashboardPage } from './pages/ShopOwnerDashboardPage';
import { ShoppingListPage } from './pages/ShoppingListPage';

export default function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <AuthProvider>
          <CatalogProvider>
            <div className="min-h-screen flex flex-col bg-theme-cream text-slate-900">
              <Navbar />
              <main className="flex-1">
                <Routes>
                  <Route path="/" element={<HomePage />} />
                  <Route path="/products" element={<ProductsPage />} />
                  <Route path="/nearby-shops" element={<NearbyShopsPage />} />
                  <Route path="/compare" element={<ComparePricesPage />} />
                  <Route path="/compare/:productId" element={<ComparePricesPage />} />
                  <Route path="/shopping-list" element={<ShoppingListPage />} />
                  <Route path="/login" element={<CustomerLoginPage />} />
                  <Route path="/register" element={<CustomerRegisterPage />} />
                  <Route path="/dashboard" element={<CustomerDashboardPage />} />
                  <Route path="/shop-owner/login" element={<ShopOwnerLoginPage />} />
                  <Route path="/shop-owner/register" element={<ShopOwnerRegisterPage />} />
                  <Route path="/shop-owner/dashboard" element={<ShopOwnerDashboardPage />} />
                  <Route path="/admin" element={<AdminDashboardPage />} />
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </main>
              <Footer />
            </div>
          </CatalogProvider>
        </AuthProvider>
      </BrowserRouter>
    </ErrorBoundary>
  );
}
