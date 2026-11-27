import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  Award,
  Clock,
  MapPin,
  Plus,
  ShieldCheck,
  Store,
} from 'lucide-react';
import { formatINR, formatTimestamp, SAMPLE_SHOPS } from '../data/initialCatalog';
import { useCatalog } from '../context/CatalogContext';
import { LocationSelectorModal } from '../components/LocationSelectorModal';
import { ProductImage } from '../components/ProductImage';

export function ComparePricesPage() {
  const { productId } = useParams<{ productId?: string }>();
  const navigate = useNavigate();
  const {
    products,
    getPricesForProduct,
    getSampleComparisonForProduct,
    customerLocation,
    radiusKm,
    addToShoppingList,
    catalogLoading,
  } = useCatalog();

  const [selectedId, setSelectedId] = useState<string>(productId || products[0]?.id || '');
  const [locModalOpen, setLocModalOpen] = useState(false);
  const [withinRadiusOnly, setWithinRadiusOnly] = useState(true);
  const [addedMsg, setAddedMsg] = useState(false);

  useEffect(() => {
    if (productId) {
      setSelectedId(productId);
    } else if (!selectedId && products.length > 0) {
      setSelectedId(products[0].id);
    }
  }, [productId, products, selectedId]);

  const activeProduct = useMemo(
    () => products.find((p) => p.id === selectedId) || products[0] || null,
    [products, selectedId]
  );

  const allProductPrices = useMemo(() => {
    if (!activeProduct) return [];
    return getPricesForProduct(activeProduct.id);
  }, [activeProduct, getPricesForProduct]);

  const visiblePrices = useMemo(() => {
    if (!withinRadiusOnly) return allProductPrices;
    return allProductPrices.filter((entry) => entry.shop.distanceKm <= radiusKm);
  }, [allProductPrices, withinRadiusOnly, radiusKm]);

  const lowestEntry = visiblePrices[0] || null;

  const sampleComparison = useMemo(() => {
    if (!activeProduct) return null;
    return getSampleComparisonForProduct(activeProduct.id);
  }, [activeProduct, getSampleComparisonForProduct]);

  const sortedSampleEntries = useMemo(() => {
    if (!sampleComparison) return [];
    return [...sampleComparison.pricesByShop].sort((a, b) => a.price - b.price);
  }, [sampleComparison]);

  const handleAddToList = async () => {
    if (!activeProduct) return;
    await addToShoppingList(activeProduct, 1);
    setAddedMsg(true);
    setTimeout(() => setAddedMsg(false), 1600);
  };

  return (
    <div className="bg-theme-cream min-h-[85vh]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
        <div className="bg-white border border-emerald-200/80 rounded-2xl p-6 shadow-sm flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
          <div>
            <h1 className="font-display text-3xl font-extrabold text-slate-900">
              Compare Grocery Prices
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              Compare admin-verified prices near{' '}
              <button
                type="button"
                onClick={() => setLocModalOpen(true)}
                className="font-semibold text-green-700 underline underline-offset-4 cursor-pointer"
              >
                {customerLocation.label} ({radiusKm} km)
              </button>{' '}
              alongside our separate 3-shop sample catalogue (Quickart, Freshmart, Dailymart).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={withinRadiusOnly}
                onChange={(e) => setWithinRadiusOnly(e.target.checked)}
                className="rounded border-slate-300 text-green-600 focus:ring-green-600"
              />
              <span>Within {radiusKm} km radius only</span>
            </label>

            <select
              value={activeProduct?.id || ''}
              onChange={(e) => {
                setSelectedId(e.target.value);
                navigate(`/compare/${e.target.value}`, { replace: true });
              }}
              className="px-3.5 py-2 rounded-xl border border-emerald-200 bg-amber-50/40 text-sm font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-green-600"
            >
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.unit})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Product Selector Chips */}
        <div className="flex items-center gap-2 overflow-x-auto pb-3 mb-8">
          {products.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => {
                setSelectedId(p.id);
                navigate(`/compare/${p.id}`, { replace: true });
              }}
              className={`px-3.5 py-1.5 rounded-xl border text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                activeProduct?.id === p.id
                  ? 'bg-green-600 border-green-600 text-white shadow-xs'
                  : 'bg-white border-emerald-200 text-slate-700 hover:bg-emerald-50'
              }`}
            >
              {p.name}
            </button>
          ))}
        </div>

        {activeProduct && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Selected Product Overview (Uniform 4:3 Image) */}
            <div className="lg:col-span-4 bg-white border border-emerald-200 rounded-2xl overflow-hidden shadow-sm">
            <ProductImage
              src={activeProduct.imageUrl}
              alt={activeProduct.name}
              focalPoint={activeProduct.imageFocalPoint || 'center center'}
              className="w-full aspect-[4/3]"
            />
            <div className="p-5">
              <div className="text-xs text-slate-500 flex items-center gap-1.5">
                <span>{activeProduct.categoryName}</span>
                <span aria-hidden="true">·</span>
                <span>Unit: {activeProduct.unit}</span>
              </div>
              <h2 className="mt-1 text-2xl font-bold text-slate-900">
                {activeProduct.name} – {activeProduct.unit}
              </h2>

              <div className="mt-4 pt-4 border-t border-slate-100 space-y-3">
                {lowestEntry ? (
                  <div>
                    <p className="text-xs font-semibold text-green-700 flex items-center gap-1">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      <span>Best Verified Real-Shop Price</span>
                    </p>
                    <p className="font-mono-num text-2xl font-extrabold text-slate-900 mt-0.5">
                      {formatINR(lowestEntry.price.price)}{' '}
                      <span className="text-sm font-normal text-slate-500">
                        / {lowestEntry.price.unit}
                      </span>
                    </p>
                    <p className="text-xs text-slate-600 mt-0.5">
                      At {lowestEntry.shop.shopName} ({lowestEntry.shop.distanceKm} km)
                    </p>
                  </div>
                ) : (
                  <p className="text-xs font-semibold text-slate-500">
                    Verified real-shop price: Price unavailable.
                  </p>
                )}

                {sampleComparison && (
                  <div className="rounded-xl bg-amber-50/70 border border-amber-200 p-3">
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="text-[10px] font-bold uppercase tracking-wide text-amber-900">
                        SAMPLE DATA Summary
                      </span>
                      {sampleComparison.savingsAmount > 0 && (
                        <span className="font-mono-num text-xs font-bold text-orange-600">
                          Save {formatINR(sampleComparison.savingsAmount)}
                        </span>
                      )}
                    </div>
                    <p className="text-xs font-bold text-green-800">
                      Cheapest price: {sampleComparison.cheapestShopName} –{' '}
                      <span className="font-mono-num">
                        {formatINR(sampleComparison.cheapestPrice)}
                      </span>
                    </p>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={handleAddToList}
                className={`mt-5 w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors cursor-pointer ${
                  addedMsg
                    ? 'bg-orange-500 text-white'
                    : 'bg-green-600 text-white hover:bg-green-700'
                }`}
              >
                <Plus className="w-4 h-4" />
                <span>{addedMsg ? 'Added to Shopping List' : 'Add to Shopping List'}</span>
              </button>
            </div>
          </div>

          {/* Right Column: Sample 3-Shop Comparison + Verified Real Shops (Separated) */}
          <div className="lg:col-span-8 space-y-8">
            {/* Section 1: Sample 3-Shop Price Comparison */}
            {sampleComparison && (
              <section className="bg-white border border-amber-200 rounded-2xl p-5 sm:p-6 shadow-xs">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded-md bg-amber-100 text-amber-900 text-[10px] font-bold border border-amber-300">
                        SAMPLE DATA
                      </span>
                      <h3 className="text-lg font-bold text-slate-900">
                        3-Shop Sample Price Comparison
                      </h3>
                    </div>
                    <p className="text-xs text-slate-600 mt-1">
                      Illustrative development/test prices for Quickart, Freshmart, and Dailymart (not actual market or verified store prices).
                    </p>
                  </div>
                  <div className="text-xs text-slate-500 flex items-center gap-1 shrink-0">
                    <Clock className="w-3.5 h-3.5" />
                    <span>Updated: {sampleComparison.lastUpdated}</span>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-4">
                  {sortedSampleEntries.map((entry) => {
                    const meta = SAMPLE_SHOPS.find((s) => s.key === entry.key);
                    return (
                      <div
                        key={entry.key}
                        className={`rounded-xl border p-4 transition-all ${
                          entry.isCheapest
                            ? 'bg-green-50 border-green-500 shadow-xs'
                            : 'bg-slate-50/50 border-slate-200'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-bold text-slate-900">
                            {entry.shopName}
                          </span>
                          {entry.isCheapest && (
                            <span className="px-2 py-0.5 rounded-md bg-green-600 text-white text-[10px] font-bold">
                              Cheapest
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-500 mt-0.5">{meta?.area}</p>
                        <p
                          className={`font-mono-num text-2xl font-extrabold mt-2 ${
                            entry.isCheapest ? 'text-green-700' : 'text-slate-900'
                          }`}
                        >
                          {formatINR(entry.price)}
                        </p>
                        <p className="text-[11px] text-slate-500">per {activeProduct.unit}</p>
                      </div>
                    );
                  })}
                </div>

                <div className="rounded-xl bg-green-50 border border-green-200 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2 font-semibold text-green-900">
                    <Award className="w-4 h-4 text-orange-500 shrink-0" />
                    <span>
                      Cheapest sample shop: <strong>{sampleComparison.cheapestShopName}</strong> –{' '}
                      <span className="font-mono-num font-bold">
                        {formatINR(sampleComparison.cheapestPrice)}
                      </span>
                    </span>
                  </div>
                  <div className="font-mono-num font-bold text-orange-700">
                    Savings vs highest sample shop: {formatINR(sampleComparison.savingsAmount)}
                  </div>
                </div>

                <div className="mt-3 flex items-center gap-1.5 text-[11px] text-amber-800">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    Sample data is kept separate from verified production shops below.
                  </span>
                </div>
              </section>
            )}

            {/* Section 2: Verified Real Participating Shops (Production Data) */}
            <section className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                    <ShieldCheck className="w-5 h-5 text-green-600" />
                    <span>Verified Real Participating Shops (Production)</span>
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Only admin-approved prices submitted by real registered shops appear here.
                  </p>
                </div>
              </div>

              {catalogLoading ? (
                <div className="space-y-3">
                  {[1, 2, 3].map((n) => (
                    <div key={n} className="h-28 rounded-2xl bg-slate-100 animate-pulse" />
                  ))}
                </div>
              ) : visiblePrices.length === 0 ? (
                <div className="bg-green-50/40 border border-slate-200 rounded-2xl p-8 text-center">
                  <Store className="w-9 h-9 text-slate-400 mx-auto mb-2.5" />
                  <h4 className="text-base font-bold text-slate-900">Price unavailable.</h4>
                  <p className="text-sm text-slate-600 mt-1 max-w-md mx-auto">
                    No approved participating real shops have submitted an active verified price for{' '}
                    {activeProduct.name}
                    {withinRadiusOnly ? ` within ${radiusKm} km of ${customerLocation.label}` : ''}.
                  </p>
                  {withinRadiusOnly && allProductPrices.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setWithinRadiusOnly(false)}
                      className="mt-4 px-4 py-2 rounded-xl bg-green-600 text-white text-xs font-semibold hover:bg-green-700 cursor-pointer"
                    >
                      Show All Chennai Participating Shops ({allProductPrices.length})
                    </button>
                  )}
                </div>
              ) : (
                visiblePrices.map((entry, idx) => {
                  const isBest = idx === 0;
                  return (
                    <div
                      key={entry.price.id}
                      className={`rounded-2xl border p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-all ${
                        isBest
                          ? 'bg-green-50/70 border-green-500 shadow-xs'
                          : 'bg-white border-slate-200'
                      }`}
                    >
                      <div className="flex items-start gap-4">
                        <div className="w-16 h-16 rounded-xl overflow-hidden bg-slate-100 shrink-0 border border-slate-200">
                          {entry.shop.photoUrl ? (
                            <img
                              src={entry.shop.photoUrl}
                              alt={entry.shop.shopName}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-green-700">
                              <Store className="w-6 h-6" />
                            </div>
                          )}
                        </div>

                        <div>
                          <div className="flex flex-wrap items-center gap-2 text-xs">
                            {isBest && (
                              <span className="inline-flex items-center gap-1 font-bold text-green-700">
                                <Award className="w-4 h-4 text-orange-500" />
                                Best Verified Price!
                              </span>
                            )}
                            {isBest && <span aria-hidden="true" className="text-slate-300">·</span>}
                            <span className="inline-flex items-center gap-1 font-semibold text-green-700">
                              <ShieldCheck className="w-3.5 h-3.5" />
                              Verified
                            </span>
                            <span aria-hidden="true" className="text-slate-300">·</span>
                            <span className="font-mono-num text-slate-600">
                              {entry.shop.distanceKm} km away
                            </span>
                          </div>

                          <h4 className="text-base font-bold text-slate-900 mt-1">
                            {entry.shop.shopName}
                          </h4>
                          <p className="text-xs text-slate-600 flex items-center gap-1 mt-0.5">
                            <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            <span>{entry.shop.address}</span>
                          </p>
                          <p className="text-xs text-slate-500 flex items-center gap-1 mt-1">
                            <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            <span>Updated {formatTimestamp(entry.price.updatedAt)}</span>
                          </p>
                        </div>
                      </div>

                      <div className="sm:text-right shrink-0 border-t sm:border-t-0 pt-3 sm:pt-0 border-slate-100 flex sm:flex-col items-center sm:items-end justify-between gap-2">
                        {entry.price.priceImageUrl && (
                          <img
                            src={entry.price.priceImageUrl}
                            alt={`${activeProduct.name} at ${entry.shop.shopName}`}
                            referrerPolicy="no-referrer"
                            className="w-14 h-12 rounded-lg object-cover border border-slate-200"
                          />
                        )}
                        <div>
                          <p className="font-mono-num text-2xl font-extrabold text-slate-900">
                            {formatINR(entry.price.price)}
                          </p>
                          <p className="text-xs text-slate-500">per {entry.price.unit}</p>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </section>
          </div>
        </div>
      )}

      <LocationSelectorModal open={locModalOpen} onClose={() => setLocModalOpen(false)} />
      </div>
    </div>
  );
}
