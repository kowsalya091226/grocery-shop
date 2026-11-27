import { useState } from 'react';
import { Link } from 'react-router-dom';
import { LocateFixed, MapPin, Sliders, Store } from 'lucide-react';
import { useCatalog } from '../context/CatalogContext';
import { ChennaiMap } from '../components/ChennaiMap';
import { LocationSelectorModal } from '../components/LocationSelectorModal';
import { ShopCard } from '../components/ShopCard';

export function NearbyShopsPage() {
  const {
    customerLocation,
    radiusKm,
    setRadiusKm,
    nearestThreeShops,
    nearbyShops,
    detectBrowserLocation,
    locationDetecting,
    locationError,
    catalogLoading,
  } = useCatalog();

  const [locModalOpen, setLocModalOpen] = useState(false);
  const [focusedShopId, setFocusedShopId] = useState<string | null>(null);

  return (
    <div className="bg-theme-sunrise min-h-[85vh]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
        <div className="bg-white border border-orange-200 rounded-2xl p-6 shadow-sm flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-6">
          <div>
            <h1 className="font-display text-3xl font-extrabold text-slate-900">
              Nearby Participating Shops
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              Showing up to 3 nearest admin-approved grocery stores within {radiusKm} km of{' '}
              <span className="font-semibold text-green-700">{customerLocation.label}</span>.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => detectBrowserLocation().catch(() => {})}
              disabled={locationDetecting}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-green-600 text-white text-xs font-semibold hover:bg-green-700 disabled:opacity-60 transition-colors cursor-pointer"
            >
              <LocateFixed className="w-4 h-4" />
              <span>{locationDetecting ? 'Detecting...' : 'Use My Location'}</span>
            </button>

            <button
              type="button"
              onClick={() => setLocModalOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-orange-500 text-white text-xs font-semibold hover:bg-orange-600 transition-colors cursor-pointer"
            >
              <MapPin className="w-4 h-4" />
              <span>Change Location</span>
            </button>

            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border border-amber-300 bg-amber-50">
              <Sliders className="w-3.5 h-3.5 text-orange-600" />
              <label htmlFor="radius-select" className="text-xs font-semibold text-slate-700">
                Radius:
              </label>
              <select
                id="radius-select"
                value={radiusKm}
                onChange={(e) => setRadiusKm(Number(e.target.value))}
                className="text-xs font-bold text-slate-900 bg-transparent focus:outline-none cursor-pointer"
              >
                <option value={3}>3 km</option>
                <option value={5}>5 km</option>
                <option value={10}>10 km</option>
                <option value={15}>15 km</option>
                <option value={25}>25 km</option>
              </select>
            </div>
          </div>
        </div>

        {locationError && (
          <div className="mb-6 bg-orange-50 border border-orange-200 rounded-xl px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-orange-800">
            <span>{locationError}</span>
            <button
              type="button"
              onClick={() => setLocModalOpen(true)}
              className="font-semibold underline underline-offset-4 text-left cursor-pointer"
            >
              Select Chennai Area Manually
            </button>
          </div>
        )}

        {/* Interactive Leaflet Map */}
        <div className="mb-8 bg-white p-2 rounded-2xl border border-emerald-200 shadow-sm">
          <ChennaiMap
            centerLat={customerLocation.lat}
            centerLng={customerLocation.lng}
            radiusKm={radiusKm}
            shops={nearestThreeShops}
            focusedShopId={focusedShopId}
            heightClass="h-80 sm:h-96"
          />
        </div>

      {/* Nearest Participating Shops (Max 3) */}
      {catalogLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-80 rounded-2xl bg-slate-100 animate-pulse" />
          ))}
        </div>
      ) : nearestThreeShops.length === 0 ? (
        <div className="bg-green-50/40 border border-slate-200 rounded-2xl p-10 text-center">
          <Store className="w-10 h-10 text-green-600 mx-auto mb-3 opacity-80" />
          <h2 className="text-lg font-bold text-slate-900">
            No participating shops found in your area yet.
          </h2>
          <p className="text-sm text-slate-600 mt-1 max-w-md mx-auto">
            Only registered and admin-approved Chennai shops appear here. Try increasing your search radius or changing your neighbourhood.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => setLocModalOpen(true)}
              className="px-4 py-2 rounded-xl bg-green-600 text-white text-xs font-semibold hover:bg-green-700 cursor-pointer"
            >
              Change Location or Radius
            </button>
            <Link
              to="/shop-owner/register"
              className="px-4 py-2 rounded-xl border border-slate-200 bg-white text-slate-800 text-xs font-semibold hover:bg-slate-50"
            >
              Own a Shop? Register Here
            </Link>
          </div>
        </div>
      ) : (
        <div>
          <div className="flex items-center justify-between mb-4">
            <p className="text-sm font-semibold text-slate-800">
              Showing {nearestThreeShops.length} nearest verified{' '}
              {nearestThreeShops.length === 1 ? 'shop' : 'shops'}
              {nearbyShops.length > 3 ? ` (out of ${nearbyShops.length} within ${radiusKm} km)` : ''}
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {nearestThreeShops.map((shop) => (
              <ShopCard
                key={shop.id}
                shop={shop}
                onViewOnMap={(selected) => {
                  setFocusedShopId(selected.id);
                  window.scrollTo({ top: 120, behavior: 'smooth' });
                }}
              />
            ))}
          </div>
        </div>
      )}

        <LocationSelectorModal open={locModalOpen} onClose={() => setLocModalOpen(false)} />
      </div>
    </div>
  );
}
