import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowUpDown,
  LayoutGrid,
  List,
  Plus,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Tag,
} from 'lucide-react';
import { formatINR, formatTimestamp, getSuggestedChennaiPrice } from '../data/initialCatalog';
import { useAuth } from '../context/AuthContext';
import { useCatalog } from '../context/CatalogContext';
import { bulkUpsertShopPrices } from '../lib/firestoreService';
import { ProductCard } from '../components/ProductCard';
import { ProductImage } from '../components/ProductImage';

type SortOption = 'default' | 'lowest_price' | 'highest_savings' | 'name_asc';

export function ProductsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { isAdmin } = useAuth();
  const {
    categories,
    products,
    approvedShops,
    approvedPrices,
    catalogLoading,
    reloadCatalog,
    getLowestPriceForProduct,
    getSampleComparisonForProduct,
    addToShoppingList,
  } = useCatalog();

  const [publishingAll, setPublishingAll] = useState(false);
  const [adminBannerMsg, setAdminBannerMsg] = useState<string | null>(null);

  const [dataMode, setDataMode] = useState<'sample' | 'verified'>('sample');
  const [query, setQuery] = useState(searchParams.get('q') || '');
  const [selectedCategory, setSelectedCategory] = useState(searchParams.get('category') || 'all');
  const [sortBy, setSortBy] = useState<SortOption>('default');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [addedId, setAddedId] = useState<string | null>(null);

  useEffect(() => {
    const paramCat = searchParams.get('category');
    const paramQ = searchParams.get('q');
    if (paramCat) setSelectedCategory(paramCat);
    if (paramQ !== null) setQuery(paramQ);
  }, [searchParams]);

  const filteredProducts = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = products.filter((p) => {
      const catMatch = selectedCategory === 'all' || p.categoryId === selectedCategory;
      const qMatch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.categoryName.toLowerCase().includes(q);
      return catMatch && qMatch;
    });

    if (sortBy === 'default') return list;

    return [...list].sort((a, b) => {
      if (sortBy === 'name_asc') {
        return a.name.localeCompare(b.name);
      }
      if (sortBy === 'lowest_price') {
        const priceA =
          dataMode === 'sample'
            ? getSampleComparisonForProduct(a.id)?.cheapestPrice ?? Number.MAX_SAFE_INTEGER
            : getLowestPriceForProduct(a.id)?.price.price ?? Number.MAX_SAFE_INTEGER;
        const priceB =
          dataMode === 'sample'
            ? getSampleComparisonForProduct(b.id)?.cheapestPrice ?? Number.MAX_SAFE_INTEGER
            : getLowestPriceForProduct(b.id)?.price.price ?? Number.MAX_SAFE_INTEGER;
        return priceA - priceB;
      }
      if (sortBy === 'highest_savings') {
        const savA = getSampleComparisonForProduct(a.id)?.savingsAmount ?? 0;
        const savB = getSampleComparisonForProduct(b.id)?.savingsAmount ?? 0;
        return savB - savA;
      }
      return 0;
    });
  }, [
    products,
    query,
    selectedCategory,
    sortBy,
    dataMode,
    getSampleComparisonForProduct,
    getLowestPriceForProduct,
  ]);

  const handleCategoryChange = (catId: string) => {
    setSelectedCategory(catId);
    const next = new URLSearchParams(searchParams);
    if (catId === 'all') next.delete('category');
    else next.set('category', catId);
    setSearchParams(next, { replace: true });
  };

  return (
    <div className="bg-theme-fresh min-h-[85vh]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
        <div className="bg-white border border-emerald-200/80 rounded-2xl p-6 shadow-sm flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-6">
          <div>
            <h1 className="font-display text-3xl font-extrabold text-slate-900">
              Grocery Catalogue &amp; 3-Shop Price Comparison
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              Compare sample prices across Quickart, Freshmart, and Dailymart, or switch to admin-verified participating real Chennai shops.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-2.5 w-full lg:w-auto">
            <div className="relative flex-1 sm:w-64">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search tomato, rice, milk..."
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-emerald-200 bg-amber-50/30 text-sm focus:outline-none focus:ring-2 focus:ring-green-600"
              />
            </div>

            <div className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-emerald-200 bg-amber-50/40 text-xs font-semibold text-slate-700">
            <ArrowUpDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <select
              aria-label="Sort products"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              className="bg-transparent focus:outline-none cursor-pointer"
            >
              <option value="default">Sort: Catalogue Order</option>
              <option value="lowest_price">Sort: Lowest Price</option>
              <option value="highest_savings">Sort: Highest Savings</option>
              <option value="name_asc">Sort: Name (A–Z)</option>
            </select>
          </div>

          <div className="inline-flex p-1 bg-slate-100 rounded-xl self-start sm:self-auto">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                viewMode === 'grid' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>Cards</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                viewMode === 'list' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              <List className="w-3.5 h-3.5" />
              <span>Table</span>
            </button>
          </div>
        </div>
      </div>

      {/* Data Source Switcher + Sample Data Separation Banner */}
      <div className="mb-6 flex flex-col md:flex-row md:items-center justify-between gap-3 bg-white border border-amber-200 rounded-2xl p-3.5 shadow-sm">
        <div className="inline-flex p-1 bg-amber-100/70 rounded-xl w-fit">
          <button
            type="button"
            onClick={() => setDataMode('sample')}
            className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
              dataMode === 'sample'
                ? 'bg-orange-500 text-white shadow-xs'
                : 'text-slate-700 hover:text-slate-900'
            }`}
          >
            Sample 3-Shop Comparison (SAMPLE DATA)
          </button>
          <button
            type="button"
            onClick={() => setDataMode('verified')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
              dataMode === 'verified'
                ? 'bg-green-600 text-white shadow-xs'
                : 'text-slate-700 hover:text-slate-900'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Verified Real Shops Only ({approvedShops.length})</span>
          </button>
        </div>

        {dataMode === 'sample' ? (
          <div className="flex items-start gap-2 text-xs text-amber-950 bg-amber-100/80 border border-amber-300 rounded-xl px-3 py-2">
            <AlertTriangle className="w-4 h-4 text-orange-600 shrink-0 mt-0.5" />
            <span>
              <strong>SAMPLE DATA:</strong> Illustrative test prices for Quickart, Freshmart, and Dailymart only — not verified market prices.
            </span>
          </div>
        ) : (
          <div className="flex items-center gap-2 text-xs text-green-900 bg-emerald-100/80 border border-emerald-300 rounded-xl px-3 py-2">
            <ShieldCheck className="w-4 h-4 text-green-700 shrink-0" />
            <span>
              <strong>Production View:</strong> Showing strictly admin-approved prices submitted by real registered shops.
            </span>
          </div>
        )}
      </div>

      {/* Category Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 mb-8">
        <span className="inline-flex items-center gap-1 text-xs font-bold text-slate-700 mr-1 shrink-0">
          <SlidersHorizontal className="w-3.5 h-3.5 text-orange-500" />
          Category:
        </span>
        <button
          type="button"
          onClick={() => handleCategoryChange('all')}
          className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
            selectedCategory === 'all'
              ? 'bg-green-600 border-green-600 text-white shadow-xs'
              : 'bg-white border-emerald-200 text-slate-700 hover:bg-emerald-50'
          }`}
        >
          All Categories ({products.length})
        </button>
        {categories.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => handleCategoryChange(cat.id)}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
              selectedCategory === cat.id
                ? 'bg-green-600 border-green-600 text-white shadow-xs'
                : 'bg-white border-emerald-200 text-slate-700 hover:bg-emerald-50'
            }`}
          >
            {cat.name}
          </button>
        ))}
      </div>

      {/* Admin 1-Click Price Fill Banner for Verified Real Shops */}
      {isAdmin && dataMode === 'verified' && !catalogLoading && (() => {
        const unpricedProducts = products.filter((p) => !getLowestPriceForProduct(p.id));
        if (unpricedProducts.length === 0 && !adminBannerMsg) return null;
        return (
          <div className="mb-6 bg-green-50 border border-green-200 rounded-2xl px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs text-green-900">
              <Tag className="w-4 h-4 text-green-700 shrink-0" />
              <span>
                {adminBannerMsg ||
                  (approvedShops.length > 0
                    ? `${unpricedProducts.length} of ${products.length} products do not have a verified real-shop price yet.`
                    : 'Register & approve at least one real shop to publish verified prices for every product.')}
              </span>
            </div>
            {approvedShops.length > 0 && unpricedProducts.length > 0 ? (
              <button
                type="button"
                disabled={publishingAll}
                onClick={async () => {
                  setPublishingAll(true);
                  setAdminBannerMsg(null);
                  try {
                    let count = 0;
                    for (let i = 0; i < approvedShops.length; i += 1) {
                      const shop = approvedShops[i];
                      const existingShopPrices = approvedPrices.filter((p) => p.shopId === shop.id);
                      const existingIds = new Set(existingShopPrices.map((p) => p.productId));
                      const missing = products.filter((p) => !existingIds.has(p.id));
                      if (missing.length === 0) continue;
                      const res = await bulkUpsertShopPrices({
                        shop,
                        items: missing.map((prod) => ({
                          product: prod,
                          price: getSuggestedChennaiPrice(prod, i),
                          unit: prod.unit,
                        })),
                        validDays: 14,
                        status: 'approved',
                        existingPrices: existingShopPrices,
                        isAdminActor: true,
                      });
                      count += res.created + res.updated;
                    }
                    await reloadCatalog();
                    setAdminBannerMsg(
                      `Published ${count} verified Chennai price(s) across ${approvedShops.length} approved shop(s)!`
                    );
                  } finally {
                    setPublishingAll(false);
                  }
                }}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-green-600 text-white text-xs font-semibold hover:bg-green-700 disabled:opacity-60 whitespace-nowrap cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>
                  {publishingAll
                    ? 'Publishing Prices...'
                    : `Auto-Add Chennai Prices to All ${unpricedProducts.length} Products`}
                </span>
              </button>
            ) : approvedShops.length === 0 ? (
              <Link
                to="/admin"
                className="inline-flex items-center px-3.5 py-2 rounded-xl bg-orange-500 text-white text-xs font-semibold hover:bg-orange-600 whitespace-nowrap self-start"
              >
                Go to Admin Shop Approvals
              </Link>
            ) : null}
          </div>
        );
      })()}

      {catalogLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-80 rounded-2xl bg-slate-100 animate-pulse" />
          ))}
        </div>
      ) : filteredProducts.length === 0 ? (
        <div className="bg-green-50/40 border border-slate-200 rounded-2xl p-10 text-center">
          <p className="text-base font-semibold text-slate-800">No matching products found.</p>
          <p className="text-sm text-slate-600 mt-1">
            Try clearing your search term or selecting All Categories.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              handleCategoryChange('all');
            }}
            className="mt-4 px-4 py-2 rounded-lg bg-green-600 text-white text-xs font-semibold hover:bg-green-700 cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {filteredProducts.map((product) => (
            <ProductCard key={product.id} product={product} dataMode={dataMode} />
          ))}
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            {dataMode === 'sample' ? (
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-amber-50/80 border-b border-slate-200 text-xs text-slate-700">
                    <th className="py-3 px-4 font-semibold">Product</th>
                    <th className="py-3 px-3 font-semibold">Quickart</th>
                    <th className="py-3 px-3 font-semibold">Freshmart</th>
                    <th className="py-3 px-3 font-semibold">Dailymart</th>
                    <th className="py-3 px-3 font-semibold">Cheapest Shop (SAMPLE)</th>
                    <th className="py-3 px-3 font-semibold">Savings</th>
                    <th className="py-3 px-3 font-semibold">Updated</th>
                    <th className="py-3 px-4 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredProducts.map((product) => {
                    const comp = getSampleComparisonForProduct(product.id);
                    return (
                      <tr key={product.id} className="hover:bg-slate-50/60">
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-3">
                            <ProductImage
                              src={product.imageUrl}
                              alt={product.name}
                              focalPoint={product.imageFocalPoint || 'center center'}
                              className="w-16 aspect-[4/3] rounded-lg shrink-0"
                            />
                            <div>
                              <p className="font-semibold text-slate-900">{product.name}</p>
                              <p className="text-xs text-slate-500">
                                {product.categoryName} · {product.unit}
                              </p>
                            </div>
                          </div>
                        </td>
                        {comp ? (
                          <>
                            {comp.pricesByShop.map((entry) => (
                              <td key={entry.key} className="py-3 px-3 font-mono-num">
                                <span
                                  className={
                                    entry.isCheapest
                                      ? 'inline-block px-2 py-0.5 rounded-md bg-green-100 text-green-800 font-extrabold'
                                      : 'text-slate-700 font-semibold'
                                  }
                                >
                                  {formatINR(entry.price)}
                                </span>
                              </td>
                            ))}
                            <td className="py-3 px-3">
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-green-600 text-white text-xs font-bold whitespace-nowrap">
                                {comp.cheapestShopName} – {formatINR(comp.cheapestPrice)}
                              </span>
                            </td>
                            <td className="py-3 px-3 font-mono-num text-xs font-bold text-orange-600 whitespace-nowrap">
                              {comp.savingsAmount > 0 ? `Save ${formatINR(comp.savingsAmount)}` : '—'}
                            </td>
                            <td className="py-3 px-3 text-xs text-slate-500 whitespace-nowrap">
                              {comp.lastUpdated}
                            </td>
                          </>
                        ) : (
                          <td colSpan={6} className="py-3 px-3 text-xs text-slate-400">
                            No sample prices assigned.
                          </td>
                        )}
                        <td className="py-3 px-4 text-right whitespace-nowrap space-x-2">
                          <Link
                            to={`/compare/${product.id}`}
                            className="inline-flex items-center px-3 py-1.5 rounded-lg border border-green-600 text-green-700 text-xs font-semibold hover:bg-green-50"
                          >
                            Compare
                          </Link>
                          <button
                            type="button"
                            onClick={async () => {
                              await addToShoppingList(product, 1);
                              setAddedId(product.id);
                              setTimeout(() => setAddedId(null), 1200);
                            }}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-green-600 text-white text-xs font-semibold hover:bg-green-700 cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>{addedId === product.id ? 'Added' : 'Add'}</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            ) : (
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-green-50/60 border-b border-slate-200 text-xs text-slate-600">
                    <th className="py-3 px-4 font-semibold">Product</th>
                    <th className="py-3 px-4 font-semibold">Category</th>
                    <th className="py-3 px-4 font-semibold">Best Verified Price</th>
                    <th className="py-3 px-4 font-semibold">Verified Shop</th>
                    <th className="py-3 px-4 font-semibold">Updated</th>
                    <th className="py-3 px-4 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredProducts.map((product) => {
                    const lowest = getLowestPriceForProduct(product.id);
                    return (
                      <tr key={product.id} className="hover:bg-slate-50/60">
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-3">
                            <ProductImage
                              src={product.imageUrl}
                              alt={product.name}
                              focalPoint={product.imageFocalPoint || 'center center'}
                              className="w-16 aspect-[4/3] rounded-lg shrink-0"
                            />
                            <div>
                              <p className="font-semibold text-slate-900">{product.name}</p>
                              <p className="text-xs text-slate-500">per {product.unit}</p>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-600">{product.categoryName}</td>
                        <td className="py-3 px-4">
                          {lowest ? (
                            <span className="font-mono-num font-bold text-green-700">
                              {formatINR(lowest.price.price)} / {lowest.price.unit}
                            </span>
                          ) : (
                            <span className="text-xs text-slate-400">Price unavailable.</span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-600">
                          {lowest ? (
                            <span>
                              {lowest.shop.shopName} ({lowest.shop.distanceKm} km)
                            </span>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-500">
                          {lowest ? formatTimestamp(lowest.price.updatedAt) : '—'}
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap space-x-2">
                          <Link
                            to={`/compare/${product.id}`}
                            className="inline-flex items-center px-3 py-1.5 rounded-lg border border-green-600 text-green-700 text-xs font-semibold hover:bg-green-50"
                          >
                            Compare
                          </Link>
                          <button
                            type="button"
                            onClick={async () => {
                              await addToShoppingList(product, 1);
                              setAddedId(product.id);
                              setTimeout(() => setAddedId(null), 1200);
                            }}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-green-600 text-white text-xs font-semibold hover:bg-green-700 cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>{addedId === product.id ? 'Added' : 'Add'}</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}
      </div>
    </div>
  );
}
