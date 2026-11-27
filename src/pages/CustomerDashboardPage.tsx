import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Check,
  LogOut,
  MapPin,
  Search,
  ShoppingBasket,
  User as UserIcon,
} from 'lucide-react';
import { CHENNAI_AREAS, formatINR } from '../data/initialCatalog';
import { useAuth } from '../context/AuthContext';
import { useCatalog } from '../context/CatalogContext';
import { updateUserProfile } from '../lib/firestoreService';
import { LocationSelectorModal } from '../components/LocationSelectorModal';
import { ProductCard } from '../components/ProductCard';
import { ShopCard } from '../components/ShopCard';
import { EmailVerificationBanner } from './AuthPages';

export function CustomerDashboardPage() {
  const navigate = useNavigate();
  const { firebaseUser, profile, authLoading, needsVerification, refreshProfile, completeOnboardingProfile, logout } =
    useAuth();
  const {
    categories,
    products,
    nearestThreeShops,
    customerLocation,
    radiusKm,
    listItems,
    getLowestPriceForProduct,
    setCustomerLocation,
  } = useCatalog();

  const [locModalOpen, setLocModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [editingProfile, setEditingProfile] = useState(false);
  const [fullNameInput, setFullNameInput] = useState(profile?.fullName || firebaseUser?.displayName || '');
  const [phoneInput, setPhoneInput] = useState(profile?.phone || '');
  const [prefAreaInput, setPrefAreaInput] = useState(profile?.preferredLocationName || '');
  const [savingProfile, setSavingProfile] = useState(false);
  const [savedMsg, setSavedMsg] = useState(false);

  if (authLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16">
        <div className="h-40 rounded-2xl bg-slate-100 animate-pulse" />
      </div>
    );
  }

  if (!firebaseUser) {
    return (
      <div className="min-h-[75vh] bg-theme-fresh py-16 px-4">
        <div className="max-w-md mx-auto bg-white border border-emerald-200 rounded-2xl p-8 text-center shadow-md">
          <h1 className="text-xl font-bold text-slate-900">Sign In to View Your Dashboard</h1>
          <p className="text-sm text-slate-600 mt-2">
            Access your saved shopping lists, local Chennai shops, and profile settings.
          </p>
          <Link
            to="/login"
            className="mt-5 inline-block px-5 py-2.5 rounded-xl bg-green-600 text-white text-sm font-semibold hover:bg-green-700"
          >
            Go to Sign In
          </Link>
        </div>
      </div>
    );
  }

  if (needsVerification) {
    return <EmailVerificationBanner />;
  }

  const popularProducts = products.filter((p) => p.isPopular).slice(0, 4);
  const cheapestVerifiedItems = products
    .map((p) => ({ product: p, lowest: getLowestPriceForProduct(p.id) }))
    .filter((x) => x.lowest !== null)
    .slice(0, 6);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const matchedArea = CHENNAI_AREAS.find((a) => `${a.name}, Chennai` === prefAreaInput || a.name === prefAreaInput);
      const lat = matchedArea ? matchedArea.lat : customerLocation.lat;
      const lng = matchedArea ? matchedArea.lng : customerLocation.lng;
      const locLabel = matchedArea ? `${matchedArea.name}, Chennai` : prefAreaInput || customerLocation.label;

      if (profile) {
        await updateUserProfile(profile, {
          fullName: fullNameInput || profile.fullName,
          phone: phoneInput,
          preferredLocationName: locLabel,
          preferredLat: lat,
          preferredLng: lng,
        });
        await refreshProfile();
      } else {
        await completeOnboardingProfile({
          fullName: fullNameInput || firebaseUser.displayName || 'Chennai Customer',
          phone: phoneInput,
          role: 'customer',
        });
      }
      if (matchedArea) {
        setCustomerLocation({
          label: `${matchedArea.name}, Chennai`,
          lat: matchedArea.lat,
          lng: matchedArea.lng,
          source: 'manual',
        });
      }
      setSavedMsg(true);
      setEditingProfile(false);
      setTimeout(() => setSavedMsg(false), 2000);
    } finally {
      setSavingProfile(false);
    }
  };

  return (
    <div className="bg-theme-fresh min-h-[85vh]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-10">
        {/* Header Welcome Card */}
        <div className="bg-gradient-to-r from-emerald-600 via-green-600 to-emerald-700 border-b-4 border-amber-400 rounded-2xl p-6 sm:p-8 text-white shadow-md flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-amber-200">
              Customer Dashboard
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold mt-1">
              Welcome, {profile?.fullName || firebaseUser.displayName || 'Shopper'}!
            </h1>
            <div className="mt-2 flex flex-wrap items-center gap-3 text-sm text-emerald-50">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-amber-300" />
                <span>
                  {customerLocation.label} ({radiusKm} km radius)
                </span>
              </span>
              <button
                type="button"
                onClick={() => setLocModalOpen(true)}
                className="px-3 py-1 rounded-lg bg-amber-400 text-slate-950 hover:bg-amber-300 text-xs font-bold transition-colors cursor-pointer"
              >
                Change Location
              </button>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                navigate(searchQuery.trim() ? `/products?q=${encodeURIComponent(searchQuery.trim())}` : '/products');
              }}
              className="flex gap-2"
            >
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search groceries..."
                  className="pl-9 pr-3 py-2 rounded-xl bg-white text-slate-900 text-sm focus:outline-none w-56"
                />
              </div>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-orange-500 text-white text-sm font-semibold hover:bg-orange-600 cursor-pointer"
              >
                Search
              </button>
            </form>
            <button
              type="button"
              onClick={() => logout().then(() => navigate('/'))}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-semibold cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>Logout</span>
            </button>
          </div>
        </div>

        {/* Categories Quick Row */}
        <section>
          <h2 className="text-lg font-bold text-slate-900 mb-3">Grocery Categories</h2>
          <div className="flex flex-wrap gap-2">
            {categories.map((cat) => (
              <Link
                key={cat.id}
                to={`/products?category=${encodeURIComponent(cat.id)}`}
                className="px-3.5 py-2 rounded-xl border border-emerald-200 bg-white hover:border-green-600 hover:bg-emerald-50 text-xs font-semibold text-slate-800 shadow-xs"
              >
                {cat.name}
              </Link>
            ))}
          </div>
        </section>

        {/* Cheapest Prices + Shopping List + Profile Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Cheapest Prices */}
          <div className="lg:col-span-5 bg-white border border-emerald-200 rounded-2xl p-5 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold text-slate-900">Cheapest Verified Prices</h2>
            <Link to="/compare" className="text-xs font-semibold text-green-700 hover:underline">
              Compare All
            </Link>
          </div>
          {cheapestVerifiedItems.length === 0 ? (
            <p className="text-sm text-slate-500">
              Price unavailable. Approved shop prices will appear here once participating stores publish active rates.
            </p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {cheapestVerifiedItems.map(({ product, lowest }) => (
                <li key={product.id} className="py-2.5 flex items-center justify-between gap-3">
                  <div>
                    <Link
                      to={`/compare/${product.id}`}
                      className="text-sm font-semibold text-slate-900 hover:text-green-700"
                    >
                      {product.name}
                    </Link>
                    <p className="text-xs text-slate-500">
                      {lowest!.shop.shopName} ({lowest!.shop.distanceKm} km)
                    </p>
                  </div>
                  <span className="font-mono-num text-sm font-bold text-green-700">
                    {formatINR(lowest!.price.price)} / {lowest!.price.unit}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Shopping List Summary */}
        <div className="lg:col-span-3 bg-white border border-orange-200 rounded-2xl p-5 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <ShoppingBasket className="w-4 h-4 text-orange-500" />
                <span>Shopping List</span>
              </h2>
              <span className="font-mono-num text-xs font-bold text-orange-700">
                {listItems.length} items
              </span>
            </div>
            {listItems.length === 0 ? (
              <p className="text-xs text-slate-500">
                Your shopping list is empty. Add groceries to compare total costs across shops.
              </p>
            ) : (
              <ul className="space-y-2 text-xs text-slate-700">
                {listItems.slice(0, 5).map((item) => (
                  <li key={item.id} className="flex justify-between">
                    <span className="truncate">{item.productName}</span>
                    <span className="font-mono-num font-semibold">
                      {item.quantity} {item.unit}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <Link
            to="/shopping-list"
            className="mt-5 block text-center py-2.5 px-4 rounded-xl bg-orange-500 text-white text-xs font-semibold hover:bg-orange-600"
          >
            Open Full Shopping List
          </Link>
        </div>

        {/* Customer Profile Card */}
        <div className="lg:col-span-4 bg-white border border-amber-200 rounded-2xl p-5 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <UserIcon className="w-4 h-4 text-green-600" />
              <span>Your Profile</span>
            </h2>
            <button
              type="button"
              onClick={() => {
                setFullNameInput(profile?.fullName || firebaseUser.displayName || '');
                setPhoneInput(profile?.phone || '');
                setPrefAreaInput(profile?.preferredLocationName || customerLocation.label);
                setEditingProfile((v) => !v);
              }}
              className="text-xs font-semibold text-green-700 hover:underline cursor-pointer"
            >
              {editingProfile ? 'Cancel' : 'Edit Profile'}
            </button>
          </div>

          {savedMsg && (
            <p className="mb-3 text-xs text-green-700 bg-green-50 border border-green-200 rounded-lg px-3 py-1.5 flex items-center gap-1.5">
              <Check className="w-3.5 h-3.5" />
              Profile updated.
            </p>
          )}

          {editingProfile ? (
            <form onSubmit={handleSaveProfile} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={fullNameInput}
                  onChange={(e) => setFullNameInput(e.target.value)}
                  className="w-full px-3 py-1.5 rounded-lg border border-slate-200 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Phone</label>
                <input
                  type="tel"
                  value={phoneInput}
                  onChange={(e) => setPhoneInput(e.target.value)}
                  className="w-full px-3 py-1.5 rounded-lg border border-slate-200 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Preferred Chennai Area
                </label>
                <select
                  value={prefAreaInput}
                  onChange={(e) => setPrefAreaInput(e.target.value)}
                  className="w-full px-3 py-1.5 rounded-lg border border-slate-200 text-xs bg-white"
                >
                  {CHENNAI_AREAS.map((a) => (
                    <option key={a.name} value={`${a.name}, Chennai`}>
                      {a.name}, Chennai
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="submit"
                disabled={savingProfile}
                className="w-full py-2 rounded-lg bg-green-600 text-white text-xs font-semibold hover:bg-green-700 cursor-pointer"
              >
                {savingProfile ? 'Saving...' : 'Save Changes'}
              </button>
            </form>
          ) : (
            <dl className="space-y-2 text-xs">
              <div>
                <dt className="text-slate-500">Name</dt>
                <dd className="font-semibold text-slate-900">
                  {profile?.fullName || firebaseUser.displayName || 'Not set'}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Email</dt>
                <dd className="font-semibold text-slate-900">{firebaseUser.email}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Phone</dt>
                <dd className="font-semibold text-slate-900">
                  {profile?.phone || 'Not provided yet'}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Saved Locality</dt>
                <dd className="font-semibold text-slate-900">
                  {profile?.preferredLocationName || customerLocation.label}
                </dd>
              </div>
            </dl>
          )}
        </div>
      </div>

      {/* Nearby Grocery Shops */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-slate-900">Nearby Grocery Shops</h2>
          <Link to="/nearby-shops" className="text-xs font-semibold text-green-700 hover:underline">
            Explore Map &amp; Radius
          </Link>
        </div>
        {nearestThreeShops.length === 0 ? (
          <div className="bg-green-50/40 border border-slate-200 rounded-2xl p-6 text-center text-sm text-slate-600">
            No participating shops found in your area yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {nearestThreeShops.map((shop) => (
              <ShopCard key={shop.id} shop={shop} onViewOnMap={() => navigate('/nearby-shops')} />
            ))}
          </div>
        )}
      </section>

      {/* Popular Products */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-slate-900">Popular Products</h2>
          <Link to="/products" className="text-xs font-semibold text-green-700 hover:underline">
            All Products
          </Link>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {popularProducts.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      </section>

        <LocationSelectorModal open={locModalOpen} onClose={() => setLocModalOpen(false)} />
      </div>
    </div>
  );
}
