import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Menu, ShoppingBasket, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCatalog } from '../context/CatalogContext';

export function Navbar() {
  const { firebaseUser, profile, isAdmin } = useAuth();
  const { listItems } = useCatalog();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const totalCount = listItems.reduce((sum, item) => sum + item.quantity, 0);

  const getPrimaryDestination = () => {
    if (!firebaseUser) return { label: 'Customer Login / Register', to: '/login' };
    if (isAdmin) return { label: 'Admin Portal', to: '/admin' };
    if (profile?.role === 'shop_owner') return { label: 'Shop Dashboard', to: '/shop-owner/dashboard' };
    return { label: 'My Dashboard', to: '/dashboard' };
  };

  const primaryAction = getPrimaryDestination();

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `whitespace-nowrap shrink-0 text-sm font-semibold transition-colors pb-0.5 border-b-2 ${
      isActive
        ? 'text-green-700 border-orange-500'
        : 'text-slate-700 border-transparent hover:text-green-700 hover:border-amber-400'
    }`;

  return (
    <header className="sticky top-0 z-40 bg-amber-50/95 backdrop-blur border-b-2 border-emerald-200/80 shadow-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        {/* Zone 1: Single-line Wordmark */}
        <Link
          to="/"
          className="inline-flex items-center gap-2 font-display text-xl font-extrabold tracking-tight text-emerald-800 whitespace-nowrap shrink-0"
        >
          <span className="w-8 h-8 rounded-xl bg-gradient-to-br from-green-600 to-emerald-700 text-amber-200 flex items-center justify-center shadow-xs">
            <ShoppingBasket className="w-4 h-4" />
          </span>
          <span>Nearby Price</span>
        </Link>

        {/* Zone 2: Concise single-line navigation links */}
        <nav className="hidden lg:flex items-center gap-5">
          <NavLink to="/products" className={navLinkClass}>
            Products
          </NavLink>
          <NavLink to="/nearby-shops" className={navLinkClass}>
            Nearby Shops
          </NavLink>
          <NavLink to="/compare" className={navLinkClass}>
            Compare Prices
          </NavLink>
          <NavLink to="/shopping-list" className={navLinkClass}>
            <span className="inline-flex items-center gap-1.5">
              <ShoppingBasket className="w-4 h-4 text-orange-500" />
              <span>Shopping List{totalCount > 0 ? ` (${Math.round(totalCount * 10) / 10})` : ''}</span>
            </span>
          </NavLink>
          <NavLink to="/shop-owner/register" className={navLinkClass}>
            Register Shop
          </NavLink>
        </nav>

        {/* Zone 3: Primary Account Actions */}
        <div className="flex items-center gap-2.5 shrink-0">
          {!firebaseUser && (
            <Link
              to="/shop-owner/login"
              className="hidden sm:inline-flex items-center justify-center px-3.5 py-2 rounded-xl border border-orange-300 bg-orange-500 text-white text-xs font-semibold hover:bg-orange-600 transition-colors whitespace-nowrap shrink-0 shadow-xs"
            >
              Shop Owner Login
            </Link>
          )}
          <button
            type="button"
            onClick={() => navigate(primaryAction.to)}
            className="hidden sm:inline-flex items-center justify-center px-4 py-2 rounded-xl bg-green-600 text-white text-sm font-semibold hover:bg-green-700 transition-colors whitespace-nowrap shrink-0 shadow-xs cursor-pointer"
          >
            {primaryAction.label}
          </button>

          <button
            type="button"
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            onClick={() => setMobileOpen((prev) => !prev)}
            className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-xl border border-emerald-200 bg-white text-emerald-800 hover:bg-emerald-50"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Menu Drawer */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-emerald-200 bg-amber-50/95 px-4 py-4 space-y-2">
          <Link
            to="/"
            onClick={() => setMobileOpen(false)}
            className="block py-2 px-3 rounded-xl text-sm font-semibold text-slate-800 bg-white/80 hover:bg-emerald-50"
          >
            Home
          </Link>
          <Link
            to="/products"
            onClick={() => setMobileOpen(false)}
            className="block py-2 px-3 rounded-xl text-sm font-semibold text-slate-800 bg-white/80 hover:bg-emerald-50"
          >
            Products
          </Link>
          <Link
            to="/nearby-shops"
            onClick={() => setMobileOpen(false)}
            className="block py-2 px-3 rounded-xl text-sm font-semibold text-slate-800 bg-white/80 hover:bg-emerald-50"
          >
            Nearby Shops
          </Link>
          <Link
            to="/compare"
            onClick={() => setMobileOpen(false)}
            className="block py-2 px-3 rounded-xl text-sm font-semibold text-slate-800 bg-white/80 hover:bg-emerald-50"
          >
            Compare Prices
          </Link>
          <Link
            to="/shopping-list"
            onClick={() => setMobileOpen(false)}
            className="block py-2 px-3 rounded-xl text-sm font-semibold text-slate-800 bg-white/80 hover:bg-emerald-50"
          >
            Shopping List {totalCount > 0 ? `(${Math.round(totalCount * 10) / 10})` : ''}
          </Link>
          <Link
            to="/shop-owner/register"
            onClick={() => setMobileOpen(false)}
            className="block py-2 px-3 rounded-xl text-sm font-semibold text-slate-800 bg-white/80 hover:bg-emerald-50"
          >
            Register Shop
          </Link>
          <div className="pt-2 border-t border-emerald-200/70 flex flex-col gap-2">
            <Link
              to={primaryAction.to}
              onClick={() => setMobileOpen(false)}
              className="block text-center py-2.5 px-4 rounded-xl bg-green-600 text-white text-sm font-semibold"
            >
              {primaryAction.label}
            </Link>
            {!firebaseUser && (
              <>
                <Link
                  to="/shop-owner/login"
                  onClick={() => setMobileOpen(false)}
                  className="block text-center py-2.5 px-4 rounded-xl bg-orange-500 text-white text-sm font-semibold"
                >
                  Shop Owner Login
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileOpen(false)}
                  className="block text-center py-2.5 px-4 rounded-xl border border-emerald-200 bg-white text-slate-800 text-sm font-semibold"
                >
                  Customer Register
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
