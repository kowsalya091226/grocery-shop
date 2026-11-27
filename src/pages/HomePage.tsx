import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  MapPin,
  Search,
  ShieldCheck,
  ShoppingBasket,
  Store,
  TrendingDown,
} from 'lucide-react';
import { HERO_BANNER_IMAGE } from '../data/initialCatalog';
import { useAuth } from '../context/AuthContext';
import { useCatalog } from '../context/CatalogContext';
import { LocationSelectorModal } from '../components/LocationSelectorModal';
import { ProductCard } from '../components/ProductCard';

export function HomePage() {
  const navigate = useNavigate();
  const { firebaseUser } = useAuth();
  const { categories, products, customerLocation, radiusKm, approvedShops } = useCatalog();
  const [searchQuery, setSearchQuery] = useState('');
  const [locModalOpen, setLocModalOpen] = useState(false);
  const [popularMode, setPopularMode] = useState<'sample' | 'verified'>('sample');

  const popularProducts = products.filter((p) => p.isPopular).slice(0, 8);

  const handleHeroSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    navigate(q ? `/products?q=${encodeURIComponent(q)}` : '/products');
  };

  const categoryCardThemes = [
    'bg-emerald-100/80 border-emerald-300 hover:bg-emerald-200/80 hover:border-emerald-500',
    'bg-amber-100/80 border-amber-300 hover:bg-amber-200/80 hover:border-amber-500',
    'bg-orange-100/80 border-orange-300 hover:bg-orange-200/80 hover:border-orange-500',
    'bg-yellow-100/80 border-yellow-300 hover:bg-yellow-200/80 hover:border-yellow-500',
  ];

  return (
    <div className="bg-theme-cream">
      {/* Hero Section */}
      <section className="bg-gradient-to-br from-emerald-100/85 via-amber-50/90 to-orange-100/75 border-b-2 border-amber-200/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 lg:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-700 mb-4">
                <span className="font-bold text-emerald-800 bg-white/80 px-2.5 py-1 rounded-lg border border-emerald-200">
                  Chennai, Tamil Nadu
                </span>
                <button
                  type="button"
                  onClick={() => setLocModalOpen(true)}
                  className="inline-flex items-center gap-1 font-semibold text-slate-800 bg-white/80 px-2.5 py-1 rounded-lg border border-orange-200 hover:border-orange-400 cursor-pointer"
                >
                  <MapPin className="w-3.5 h-3.5 text-orange-500" />
                  <span>
                    {customerLocation.label} ({radiusKm} km)
                  </span>
                </button>
              </div>

              <h1 className="font-display text-4xl sm:text-5xl font-extrabold tracking-tight text-slate-900 leading-[1.1] text-balance">
                Find the Best Grocery Prices Near You!
              </h1>

              <p className="mt-4 text-base sm:text-lg text-slate-700 leading-relaxed max-w-xl">
                Compare nearby grocery shop prices and save money every day. Verified prices submitted directly by participating neighbourhood stores across Chennai.
              </p>

              <form onSubmit={handleHeroSearch} className="mt-7 flex flex-col sm:flex-row gap-2.5">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search tomato, onion, ponni rice, dal..."
                    className="w-full pl-10 pr-4 py-3 rounded-xl border border-emerald-200 bg-white text-sm text-slate-900 placeholder:text-slate-400 shadow-xs focus:outline-none focus:ring-2 focus:ring-green-600"
                  />
                </div>
                <button
                  type="submit"
                  className="px-5 py-3 rounded-xl bg-green-600 text-white text-sm font-semibold hover:bg-green-700 transition-colors whitespace-nowrap shrink-0 shadow-xs cursor-pointer"
                >
                  Search Products
                </button>
              </form>

              <div className="mt-4 flex flex-wrap items-center gap-3">
                <Link
                  to="/nearby-shops"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-orange-500 text-white text-sm font-semibold hover:bg-orange-600 transition-colors whitespace-nowrap shadow-xs"
                >
                  <MapPin className="w-4 h-4" />
                  <span>Explore Nearby Shops</span>
                </Link>
                <Link
                  to="/compare"
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-amber-300 bg-amber-300 text-slate-900 text-sm font-bold hover:bg-amber-400 transition-colors whitespace-nowrap shadow-xs"
                >
                  <span>Compare Prices</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>

              <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-700 bg-white/75 border border-emerald-200/80 rounded-xl px-3.5 py-2 w-fit">
                <span className="font-semibold">Quick Sign In:</span>
                <Link to="/register" className="font-bold text-green-700 hover:underline">
                  Customer Register
                </Link>
                <span aria-hidden="true" className="text-slate-300">·</span>
                <Link to="/login" className="font-bold text-slate-900 hover:underline">
                  Customer Login
                </Link>
                <span aria-hidden="true" className="text-slate-300">·</span>
                <Link to="/shop-owner/login" className="font-bold text-orange-600 hover:underline">
                  Shop Owner Login
                </Link>
                <span aria-hidden="true" className="text-slate-300">·</span>
                <Link to="/shop-owner/register" className="font-bold text-emerald-800 hover:underline">
                  Register Shop
                </Link>
              </div>
            </div>

            <div className="lg:col-span-6 flex">
              <div className="w-full rounded-2xl overflow-hidden border-2 border-white shadow-md bg-amber-50 min-h-[280px] lg:min-h-[400px]">
                <img
                  src={HERO_BANNER_IMAGE}
                  alt="Fresh vegetables, Ponni rice, and daily groceries at a Chennai local market"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>

          {/* Grounded Marketplace Summary Strip */}
          <div className="mt-10 grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white rounded-2xl border border-emerald-200/80 p-4 shadow-xs">
              <p className="font-mono-num text-2xl font-extrabold text-emerald-700">{products.length}</p>
              <p className="text-xs font-medium text-slate-600 mt-0.5">Tracked Essential Groceries</p>
            </div>
            <div className="bg-white rounded-2xl border border-amber-200/80 p-4 shadow-xs">
              <p className="font-mono-num text-2xl font-extrabold text-amber-600">{categories.length}</p>
              <p className="text-xs font-medium text-slate-600 mt-0.5">Chennai Grocery Categories</p>
            </div>
            <div className="bg-white rounded-2xl border border-emerald-200/80 p-4 shadow-xs">
              <p className="font-mono-num text-2xl font-extrabold text-green-700">{approvedShops.length}</p>
              <p className="text-xs font-medium text-slate-600 mt-0.5">Verified Participating Shops</p>
            </div>
            <div className="bg-white rounded-2xl border border-orange-200/80 p-4 shadow-xs">
              <p className="font-mono-num text-2xl font-extrabold text-orange-600">100%</p>
              <p className="text-xs font-medium text-slate-600 mt-0.5">Admin-Verified Store Prices</p>
            </div>
          </div>
        </div>
      </section>

      {/* Grocery Categories */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
              Browse Grocery Categories
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              Explore daily staples, fresh produce, and cooking essentials across Chennai.
            </p>
          </div>
          <Link
            to="/products"
            className="text-sm font-bold text-green-700 hover:text-green-800 inline-flex items-center gap-1 whitespace-nowrap"
          >
            <span>View Full Catalogue</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-3">
          {categories.map((cat, idx) => (
            <Link
              key={cat.id}
              to={`/products?category=${encodeURIComponent(cat.id)}`}
              className={`group p-4 rounded-2xl border transition-colors flex flex-col justify-between shadow-xs ${
                categoryCardThemes[idx % categoryCardThemes.length]
              }`}
            >
              <span className="text-sm font-bold text-slate-900 group-hover:text-green-800">
                {cat.name}
              </span>
              <span className="mt-3 text-xs font-semibold text-slate-700 inline-flex items-center gap-1">
                <span>Browse</span>
                <ArrowRight className="w-3 h-3" />
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Popular Products */}
      <section className="bg-gradient-to-b from-amber-50/80 via-emerald-50/70 to-orange-50/60 border-y border-amber-200/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
                Popular Everyday Groceries
              </h2>
              <p className="text-sm text-slate-700 mt-1">
                {popularMode === 'sample'
                  ? 'Quickart, Freshmart & Dailymart comparison (SAMPLE DATA for testing only).'
                  : `Live admin-verified prices from participating shops near ${customerLocation.label}.`}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <div className="inline-flex p-1 bg-white border border-amber-200 rounded-xl text-xs font-semibold shadow-xs">
                <button
                  type="button"
                  onClick={() => setPopularMode('sample')}
                  className={`px-3 py-1.5 rounded-lg cursor-pointer ${
                    popularMode === 'sample'
                      ? 'bg-orange-500 text-white'
                      : 'text-slate-700 hover:text-slate-900'
                  }`}
                >
                  3-Shop Sample Data
                </button>
                <button
                  type="button"
                  onClick={() => setPopularMode('verified')}
                  className={`px-3 py-1.5 rounded-lg cursor-pointer ${
                    popularMode === 'verified'
                      ? 'bg-green-600 text-white'
                      : 'text-slate-700 hover:text-slate-900'
                  }`}
                >
                  Verified Real Shops
                </button>
              </div>
              <Link
                to="/compare"
                className="text-sm font-bold text-green-700 hover:text-green-800 inline-flex items-center gap-1 whitespace-nowrap"
              >
                <span>Compare All Products</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {popularProducts.map((product) => (
              <ProductCard key={product.id} product={product} dataMode={popularMode} />
            ))}
          </div>
        </div>
      </section>

      {/* How It Works + Benefits */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-6 bg-white border border-emerald-200/80 rounded-2xl p-6 sm:p-8 shadow-sm">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
              How Nearby Price Works
            </h2>
            <p className="text-sm text-slate-600 mt-2 mb-6">
              Real store prices, verified before they ever reach your screen.
            </p>
            <div className="space-y-5">
              <div className="flex items-start gap-4">
                <div className="w-9 h-9 rounded-xl bg-green-600 text-white font-bold text-sm flex items-center justify-center shrink-0">
                  1
                </div>
                <div>
                  <h3 className="text-base font-semibold text-slate-900">
                    Set Your Chennai Location
                  </h3>
                  <p className="text-sm text-slate-600 mt-1">
                    Use browser GPS or choose your neighbourhood—from T. Nagar and Adyar to Anna Nagar and Velachery.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-4">
                <div className="w-9 h-9 rounded-xl bg-orange-500 text-white font-bold text-sm flex items-center justify-center shrink-0">
                  2
                </div>
                <div>
                  <h3 className="text-base font-semibold text-slate-900">
                    Compare Verified Shop Prices
                  </h3>
                  <p className="text-sm text-slate-600 mt-1">
                    See side-by-side verified prices sorted lowest to highest with exact update timestamps and distances.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-4">
                <div className="w-9 h-9 rounded-xl bg-amber-400 text-slate-900 font-bold text-sm flex items-center justify-center shrink-0">
                  3
                </div>
                <div>
                  <h3 className="text-base font-semibold text-slate-900">
                    Build Your Shopping List &amp; Save
                  </h3>
                  <p className="text-sm text-slate-600 mt-1">
                    Calculate your full basket total across nearby participating shops and contact or visit the best-value store.
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 bg-white border border-orange-200/80 rounded-2xl p-6 sm:p-8 shadow-sm flex flex-col justify-between">
            <div>
              <h2 className="font-display text-2xl font-bold text-slate-900">
                Why Chennai Shoppers Trust Nearby Price
              </h2>
              <ul className="mt-5 space-y-4">
                <li className="flex items-start gap-3">
                  <ShieldCheck className="w-5 h-5 text-green-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-semibold text-slate-900">Zero Fabricated Listings</p>
                    <p className="text-xs text-slate-600 mt-0.5">
                      Only registered, admin-approved Chennai shops and verified non-expired prices appear in results.
                    </p>
                  </div>
                </li>
                <li className="flex items-start gap-3">
                  <TrendingDown className="w-5 h-5 text-orange-500 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-semibold text-slate-900">Daily Basket Savings</p>
                    <p className="text-xs text-slate-600 mt-0.5">
                      Compare whole shopping list totals across local shops before stepping out.
                    </p>
                  </div>
                </li>
                <li className="flex items-start gap-3">
                  <ShoppingBasket className="w-5 h-5 text-green-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-semibold text-slate-900">Direct Call &amp; WhatsApp</p>
                    <p className="text-xs text-slate-600 mt-0.5">
                      Reach participating local stores directly with one tap—no middleman markups.
                    </p>
                  </div>
                </li>
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-semibold text-slate-900">Transparent Timestamps</p>
                    <p className="text-xs text-slate-600 mt-0.5">
                      Every verified price shows when it was updated and its validity status.
                    </p>
                  </div>
                </li>
              </ul>
            </div>

            <div className="mt-8 pt-6 border-t border-amber-100 flex flex-col sm:flex-row gap-3">
              {!firebaseUser ? (
                <Link
                  to="/register"
                  className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-green-600 text-white text-sm font-semibold hover:bg-green-700 transition-colors"
                >
                  <span>Register as Customer</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              ) : (
                <Link
                  to="/dashboard"
                  className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-green-600 text-white text-sm font-semibold hover:bg-green-700 transition-colors"
                >
                  <span>Open Customer Dashboard</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              )}
              <Link
                to="/shop-owner/login"
                className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-orange-500 text-white text-sm font-semibold hover:bg-orange-600 transition-colors"
              >
                <Store className="w-4 h-4" />
                <span>Shop Owner Login</span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      <LocationSelectorModal open={locModalOpen} onClose={() => setLocModalOpen(false)} />
    </div>
  );
}
