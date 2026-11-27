import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  AlertTriangle,
  Award,
  Check,
  Minus,
  Plus,
  Search,
  ShieldCheck,
  ShoppingBasket,
  Store,
  Trash2,
} from 'lucide-react';
import {
  calculateDistanceKm,
  formatINR,
  SAMPLE_SHOPS,
} from '../data/initialCatalog';
import { useAuth } from '../context/AuthContext';
import { useCatalog } from '../context/CatalogContext';
import { ProductImage } from '../components/ProductImage';

export function ShoppingListPage() {
  const { firebaseUser, profile, isAdmin } = useAuth();
  const {
    categories,
    products,
    approvedShops,
    approvedPrices,
    customerLocation,
    shoppingList,
    listItems,
    getLowestPriceForProduct,
    getSampleComparisonForProduct,
    addToShoppingList,
    updateListItemQuantity,
    removeListItem,
    renameShoppingList,
  } = useCatalog();

  const [comparisonMode, setComparisonMode] = useState<'sample' | 'verified'>('sample');
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [listNameInput, setListNameInput] = useState(shoppingList?.name || 'Weekly Chennai Groceries');
  const [savingName, setSavingName] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  const productById = useMemo(
    () => new Map(products.map((p) => [p.id, p])),
    [products]
  );

  const matchingProducts = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return products.filter((p) => {
      const catMatch = categoryFilter === 'all' || p.categoryId === categoryFilter;
      const qMatch =
        !q || p.name.toLowerCase().includes(q) || p.categoryName.toLowerCase().includes(q);
      return catMatch && qMatch;
    });
  }, [products, searchTerm, categoryFilter]);

  const bestBasketSummary = useMemo(() => {
    let total = 0;
    let pricedCount = 0;
    const itemBreakdown = listItems.map((item) => {
      if (comparisonMode === 'sample') {
        const sampleComp = getSampleComparisonForProduct(item.productId);
        if (sampleComp) {
          const lineTotal = Math.round(sampleComp.cheapestPrice * item.quantity * 100) / 100;
          total += lineTotal;
          pricedCount += 1;
          return {
            item,
            unitPrice: sampleComp.cheapestPrice,
            shopName: `${sampleComp.cheapestShopName} (Sample)`,
            lineTotal,
          };
        }
      } else {
        const lowest = getLowestPriceForProduct(item.productId);
        if (lowest) {
          const lineTotal = Math.round(lowest.price.price * item.quantity * 100) / 100;
          total += lineTotal;
          pricedCount += 1;
          return {
            item,
            unitPrice: lowest.price.price,
            shopName: lowest.shop.shopName,
            lineTotal,
          };
        }
      }
      return {
        item,
        unitPrice: null,
        shopName: null,
        lineTotal: null,
      };
    });

    return {
      total: Math.round(total * 100) / 100,
      pricedCount,
      itemBreakdown,
    };
  }, [listItems, comparisonMode, getSampleComparisonForProduct, getLowestPriceForProduct]);

  const sampleShopBasketComparisons = useMemo(() => {
    if (listItems.length === 0) return [];

    const results = SAMPLE_SHOPS.map((shop) => {
      let availableTotal = 0;
      let availableCount = 0;
      const missingItems: string[] = [];
      const lineDetails: Array<{
        productName: string;
        quantity: number;
        unit: string;
        unitPrice: number | null;
        lineTotal: number | null;
      }> = [];

      for (const item of listItems) {
        const comp = getSampleComparisonForProduct(item.productId);
        const unitPrice = comp ? comp[shop.key] : null;
        if (unitPrice !== null && unitPrice > 0) {
          const lineTotal = Math.round(unitPrice * item.quantity * 100) / 100;
          availableTotal += lineTotal;
          availableCount += 1;
          lineDetails.push({
            productName: item.productName,
            quantity: item.quantity,
            unit: item.unit,
            unitPrice,
            lineTotal,
          });
        } else {
          missingItems.push(item.productName);
          lineDetails.push({
            productName: item.productName,
            quantity: item.quantity,
            unit: item.unit,
            unitPrice: null,
            lineTotal: null,
          });
        }
      }

      return {
        shop,
        availableTotal: Math.round(availableTotal * 100) / 100,
        availableCount,
        missingItems,
        lineDetails,
        isComplete: missingItems.length === 0,
      };
    })
      .filter((entry) => entry.availableCount > 0)
      .sort((a, b) => a.availableTotal - b.availableTotal);

    const maxTotal =
      results.length > 0 ? Math.max(...results.map((r) => r.availableTotal)) : 0;

    return results.map((entry) => ({
      ...entry,
      savingsVsHighest: Math.round((maxTotal - entry.availableTotal) * 100) / 100,
    }));
  }, [listItems, getSampleComparisonForProduct]);

  const verifiedShopBasketComparisons = useMemo(() => {
    if (listItems.length === 0 || approvedShops.length === 0) return [];

    return approvedShops
      .map((shop) => {
        const distanceKm = calculateDistanceKm(
          customerLocation.lat,
          customerLocation.lng,
          shop.lat,
          shop.lng
        );
        let availableTotal = 0;
        let availableCount = 0;
        const missingItems: string[] = [];
        const lineDetails: Array<{
          productName: string;
          quantity: number;
          unit: string;
          unitPrice: number | null;
          lineTotal: number | null;
        }> = [];

        for (const item of listItems) {
          const matchingPrices = approvedPrices
            .filter((p) => p.shopId === shop.id && p.productId === item.productId)
            .sort((a, b) => a.price - b.price);

          const best = matchingPrices[0];
          if (best) {
            const lineTotal = Math.round(best.price * item.quantity * 100) / 100;
            availableTotal += lineTotal;
            availableCount += 1;
            lineDetails.push({
              productName: item.productName,
              quantity: item.quantity,
              unit: best.unit,
              unitPrice: best.price,
              lineTotal,
            });
          } else {
            missingItems.push(item.productName);
            lineDetails.push({
              productName: item.productName,
              quantity: item.quantity,
              unit: item.unit,
              unitPrice: null,
              lineTotal: null,
            });
          }
        }

        return {
          shop,
          distanceKm,
          availableTotal: Math.round(availableTotal * 100) / 100,
          availableCount,
          missingItems,
          lineDetails,
          isComplete: missingItems.length === 0,
        };
      })
      .filter((entry) => entry.availableCount > 0)
      .sort((a, b) => {
        if (a.isComplete !== b.isComplete) return a.isComplete ? -1 : 1;
        if (a.availableCount !== b.availableCount) return b.availableCount - a.availableCount;
        return a.availableTotal - b.availableTotal;
      });
  }, [listItems, approvedShops, approvedPrices, customerLocation]);

  const handleSaveList = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser || !firebaseUser.emailVerified) return;
    setSavingName(true);
    try {
      await renameShoppingList(listNameInput);
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 1800);
    } finally {
      setSavingName(false);
    }
  };

  return (
    <div className="bg-theme-fresh min-h-[85vh]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
        <div className="bg-white border border-emerald-200/80 rounded-2xl p-6 shadow-sm flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
          <div>
            <h1 className="font-display text-3xl font-extrabold text-slate-900">
              Smart Grocery Shopping List
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              Add groceries, adjust quantities, and calculate shopping list totals across Quickart, Freshmart, and Dailymart (SAMPLE DATA) or verified Chennai shops.
            </p>
          </div>

          {!firebaseUser && (
            <div className="bg-amber-50 border border-amber-300 rounded-xl px-4 py-2.5 text-xs text-slate-800 flex items-center gap-3">
              <span>Sign in to save your shopping list permanently to your account.</span>
              <Link
                to="/login"
                className="font-bold text-green-700 hover:text-green-800 underline whitespace-nowrap"
              >
                Customer Login
              </Link>
            </div>
          )}
        </div>

        {/* Mode Switcher */}
        <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white border border-amber-200 rounded-2xl p-3.5 shadow-sm">
          <div className="inline-flex p-1 bg-amber-100/70 rounded-xl w-fit">
            <button
              type="button"
              onClick={() => setComparisonMode('sample')}
              className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                comparisonMode === 'sample'
                  ? 'bg-orange-500 text-white shadow-xs'
                  : 'text-slate-700 hover:text-slate-900'
              }`}
            >
              3-Shop Sample Totals (SAMPLE DATA)
            </button>
          <button
            type="button"
            onClick={() => setComparisonMode('verified')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
              comparisonMode === 'verified'
                ? 'bg-green-600 text-white shadow-xs'
                : 'text-slate-700 hover:text-slate-900'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Verified Real Shops Only ({approvedShops.length})</span>
          </button>
        </div>

        {comparisonMode === 'sample' ? (
          <p className="text-xs text-amber-900 flex items-center gap-1.5">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
            <span>
              <strong>SAMPLE DATA:</strong> Illustrative totals for Quickart, Freshmart &amp; Dailymart only.
            </span>
          </p>
        ) : (
          <p className="text-xs text-green-800 flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-green-600 shrink-0" />
            <span>Strictly calculated from admin-approved real participating shops.</span>
          </p>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Add Products & Manage List */}
        <div className="lg:col-span-6 space-y-6">
          {/* Quick Product Search & Category Filter */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5">
            <h2 className="text-base font-bold text-slate-900 mb-3">
              Add Groceries to List ({products.length})
            </h2>
            <div className="relative mb-3">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search tomato, banana, apple, rice..."
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-green-600"
              />
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto pb-2 mb-3">
              <button
                type="button"
                onClick={() => setCategoryFilter('all')}
                className={`px-3 py-1 rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer ${
                  categoryFilter === 'all'
                    ? 'bg-green-600 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                All ({products.length})
              </button>
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategoryFilter(cat.id)}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer ${
                    categoryFilter === cat.id
                      ? 'bg-green-600 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {cat.name}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-80 overflow-y-auto pr-1">
              {matchingProducts.map((prod) => {
                const sampleComp = getSampleComparisonForProduct(prod.id);
                const lowestVerified = getLowestPriceForProduct(prod.id);
                return (
                  <button
                    key={prod.id}
                    type="button"
                    onClick={() => addToShoppingList(prod, 1)}
                    className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl border border-slate-200 hover:border-green-500 hover:bg-green-50/50 text-left transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <ProductImage
                        src={prod.imageUrl}
                        alt={prod.name}
                        className="w-12 aspect-[4/3] rounded-lg shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-900 truncate">{prod.name}</p>
                        <p className="text-xs text-slate-500 truncate">
                          {prod.unit} ·{' '}
                          {comparisonMode === 'sample' ? (
                            sampleComp ? (
                              <span className="font-mono-num font-semibold text-green-700">
                                from {formatINR(sampleComp.cheapestPrice)}
                              </span>
                            ) : (
                              <span>No sample price</span>
                            )
                          ) : lowestVerified ? (
                            <span className="font-mono-num font-semibold text-green-700">
                              {formatINR(lowestVerified.price.price)}
                            </span>
                          ) : (
                            <span>No verified price</span>
                          )}
                        </p>
                      </div>
                    </div>
                    <span className="w-7 h-7 rounded-lg bg-green-600 text-white flex items-center justify-center shrink-0">
                      <Plus className="w-4 h-4" />
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Current List Items */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5">
            {firebaseUser && firebaseUser.emailVerified && (
              <form onSubmit={handleSaveList} className="flex gap-2 mb-4 pb-4 border-b border-slate-100">
                <input
                  type="text"
                  value={listNameInput}
                  onChange={(e) => setListNameInput(e.target.value)}
                  className="flex-1 px-3 py-2 rounded-lg border border-slate-200 text-sm font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-green-600"
                  placeholder="Shopping list title"
                />
                <button
                  type="submit"
                  disabled={savingName}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-green-600 text-white text-xs font-semibold hover:bg-green-700 cursor-pointer"
                >
                  {savedNotice ? <Check className="w-3.5 h-3.5" /> : null}
                  <span>{savedNotice ? 'Saved' : 'Save List'}</span>
                </button>
              </form>
            )}

            <h2 className="text-base font-bold text-slate-900 mb-3">
              Your Items ({listItems.length})
            </h2>

            {listItems.length === 0 ? (
              <div className="py-10 text-center text-slate-500">
                <ShoppingBasket className="w-10 h-10 mx-auto mb-2 opacity-60 text-green-600" />
                <p className="text-sm font-medium text-slate-700">Your shopping list is empty.</p>
                <p className="text-xs mt-1">
                  Add fruits, vegetables, or groceries above to view estimated totals.
                </p>
              </div>
            ) : (
              <>
                <ul className="divide-y divide-slate-100">
                  {bestBasketSummary.itemBreakdown.map(({ item, unitPrice, shopName, lineTotal }) => {
                    const matchedProd = productById.get(item.productId);
                    return (
                      <li key={item.id} className="py-3 flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2.5 min-w-0">
                          {matchedProd && (
                            <ProductImage
                              src={matchedProd.imageUrl}
                              alt={item.productName}
                              className="w-12 aspect-[4/3] rounded-lg shrink-0"
                            />
                          )}
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-slate-900 truncate">
                              {item.productName}
                            </p>
                            <p className="text-xs text-slate-500">
                              {unitPrice !== null && lineTotal !== null ? (
                                <span>
                                  {formatINR(unitPrice)} / {item.unit} ({shopName}) ·{' '}
                                  <span className="font-mono-num font-semibold text-green-700">
                                    {formatINR(lineTotal)}
                                  </span>
                                </span>
                              ) : (
                                <span>Unit: {item.unit} · Price unavailable</span>
                              )}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            aria-label={`Decrease quantity for ${item.productName}`}
                            onClick={() =>
                              item.quantity > 1
                                ? updateListItemQuantity(item, item.quantity - 1)
                                : removeListItem(item.id)
                            }
                            className="w-8 h-8 rounded-lg border border-slate-200 flex items-center justify-center text-slate-700 hover:bg-slate-50 cursor-pointer"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>

                          <input
                            type="number"
                            min={0.5}
                            max={500}
                            step={0.5}
                            value={item.quantity}
                            onChange={(e) => {
                              const val = Number(e.target.value);
                              if (!Number.isNaN(val) && val > 0) {
                                updateListItemQuantity(item, val);
                              }
                            }}
                            className="w-16 text-center py-1 rounded-lg border border-slate-200 font-mono-num text-sm font-semibold text-slate-900"
                          />

                          <button
                            type="button"
                            aria-label={`Increase quantity for ${item.productName}`}
                            onClick={() => updateListItemQuantity(item, item.quantity + 1)}
                            className="w-8 h-8 rounded-lg border border-slate-200 flex items-center justify-center text-slate-700 hover:bg-slate-50 cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>

                          <button
                            type="button"
                            aria-label={`Remove ${item.productName}`}
                            onClick={() => removeListItem(item.id)}
                            className="w-8 h-8 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 flex items-center justify-center cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>

                <div className="mt-4 pt-4 border-t border-slate-200 flex items-center justify-between gap-4 bg-green-50/50 rounded-xl px-4 py-3">
                  <div>
                    <p className="text-xs font-bold text-slate-800">
                      {comparisonMode === 'sample'
                        ? 'Cheapest Split-Basket Total (SAMPLE DATA)'
                        : 'Estimated Total (Best Verified Prices)'}
                    </p>
                    <p className="text-xs text-slate-600 mt-0.5">
                      {bestBasketSummary.pricedCount} of {listItems.length} items priced
                    </p>
                  </div>
                  <p className="font-mono-num text-xl font-extrabold text-green-700">
                    {bestBasketSummary.pricedCount > 0
                      ? formatINR(bestBasketSummary.total)
                      : '₹0'}
                  </p>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Right: Shop-by-Shop Totals */}
        <div className="lg:col-span-6 space-y-4">
          {comparisonMode === 'sample' ? (
            <div className="bg-white border border-amber-200 rounded-2xl p-5">
              <div className="flex items-center gap-2 mb-1">
                <span className="px-2 py-0.5 rounded-md bg-amber-100 text-amber-900 text-[10px] font-bold border border-amber-300">
                  SAMPLE DATA
                </span>
                <h2 className="text-base font-bold text-slate-900">
                  Quickart vs Freshmart vs Dailymart Totals
                </h2>
              </div>
              <p className="text-xs text-slate-500">
                Sample basket totals sorted from cheapest shop to highest. Switch to &ldquo;Verified Real Shops Only&rdquo; above for real store quotes.
              </p>

              {listItems.length === 0 ? (
                <p className="mt-6 text-sm text-slate-500">
                  Add at least one item to compare total basket costs across Quickart, Freshmart, and Dailymart.
                </p>
              ) : (
                <div className="mt-5 space-y-4">
                  {sampleShopBasketComparisons.map((entry, index) => (
                    <div
                      key={entry.shop.key}
                      className={`rounded-xl border p-4 ${
                        index === 0
                          ? 'border-green-500 bg-green-50/70 shadow-xs'
                          : 'border-slate-200 bg-white'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          {index === 0 && (
                            <span className="inline-flex items-center gap-1 text-xs font-bold text-green-700 mb-1">
                              <Award className="w-3.5 h-3.5 text-orange-500" />
                              Cheapest Sample Basket!
                              {entry.savingsVsHighest > 0
                                ? ` (Save ${formatINR(entry.savingsVsHighest)})`
                                : ''}
                            </span>
                          )}
                          <h3 className="text-base font-bold text-slate-900">
                            {entry.shop.name}
                          </h3>
                          <p className="text-xs text-slate-600">
                            {entry.shop.area} · {entry.availableCount} of {listItems.length} items priced
                          </p>
                        </div>

                        <div className="text-right">
                          <p
                            className={`font-mono-num text-xl font-extrabold ${
                              index === 0 ? 'text-green-700' : 'text-slate-900'
                            }`}
                          >
                            {formatINR(entry.availableTotal)}
                          </p>
                          <p className="text-[11px] text-amber-800 font-semibold">Sample total</p>
                        </div>
                      </div>

                      <div className="mt-3 pt-3 border-t border-slate-200/70 space-y-1.5">
                        {entry.lineDetails.map((line, i) => (
                          <div key={i} className="flex items-center justify-between text-xs">
                            <span className="text-slate-700">
                              {line.productName} × {line.quantity} ({line.unit})
                            </span>
                            {line.lineTotal !== null && line.unitPrice !== null ? (
                              <span className="font-mono-num font-semibold text-slate-900">
                                {formatINR(line.unitPrice)} × {line.quantity} ={' '}
                                {formatINR(line.lineTotal)}
                              </span>
                            ) : (
                              <span className="text-orange-700 font-medium">Price unavailable</span>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="bg-white border border-slate-200 rounded-2xl p-5">
              <h2 className="text-base font-bold text-slate-900">
                Verified Real Shop Totals (Production)
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                Calculated strictly from approved, non-expired verified prices submitted by participating real shops.
              </p>

              {listItems.length === 0 ? (
                <p className="mt-6 text-sm text-slate-500">
                  Add at least one item to compare total basket costs across participating shops.
                </p>
              ) : verifiedShopBasketComparisons.length === 0 ? (
                <div className="mt-6 bg-green-50/40 border border-slate-200 rounded-xl p-6 text-center space-y-3">
                  <Store className="w-8 h-8 text-slate-400 mx-auto" />
                  <div>
                    <p className="text-sm font-semibold text-slate-800">
                      No verified shop prices available for these items yet.
                    </p>
                    <p className="text-xs text-slate-600 mt-1 max-w-md mx-auto">
                      {approvedShops.length === 0
                        ? 'No participating Chennai shops are approved yet.'
                        : 'Submitted prices must be approved by an administrator before estimated totals can be calculated.'}
                    </p>
                  </div>
                  {(isAdmin || profile?.role === 'shop_owner') && (
                    <div className="flex flex-wrap justify-center gap-2 pt-1">
                      <Link
                        to="/shop-owner/dashboard"
                        className="px-3.5 py-2 rounded-lg bg-orange-500 text-white text-xs font-semibold hover:bg-orange-600"
                      >
                        Add Shop Prices
                      </Link>
                      {isAdmin && (
                        <Link
                          to="/admin"
                          className="px-3.5 py-2 rounded-lg bg-green-600 text-white text-xs font-semibold hover:bg-green-700"
                        >
                          Approve Pending Prices in Admin
                        </Link>
                      )}
                    </div>
                  )}
                </div>
              ) : (
                <div className="mt-5 space-y-4">
                  {verifiedShopBasketComparisons.map((entry, index) => (
                    <div
                      key={entry.shop.id}
                      className={`rounded-xl border p-4 ${
                        index === 0
                          ? 'border-green-500 bg-green-50/60'
                          : 'border-slate-200 bg-white'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          {index === 0 && (
                            <span className="inline-flex items-center gap-1 text-xs font-bold text-green-700 mb-1">
                              <Award className="w-3.5 h-3.5 text-orange-500" />
                              {entry.isComplete ? 'Lowest Complete Basket!' : 'Best Match Available'}
                            </span>
                          )}
                          <h3 className="text-base font-bold text-slate-900">
                            {entry.shop.shopName}
                          </h3>
                          <p className="text-xs text-slate-600">
                            {entry.shop.area} · {entry.distanceKm} km away · {entry.availableCount} of{' '}
                            {listItems.length} items priced
                          </p>
                        </div>

                        <div className="text-right">
                          <p className="font-mono-num text-xl font-extrabold text-slate-900">
                            {formatINR(entry.availableTotal)}
                          </p>
                          <p className="text-xs text-slate-500">Estimated total</p>
                        </div>
                      </div>

                      <div className="mt-3 pt-3 border-t border-slate-200/70 space-y-1.5">
                        {entry.lineDetails.map((line, i) => (
                          <div key={i} className="flex items-center justify-between text-xs">
                            <span className="text-slate-700">
                              {line.productName} × {line.quantity} {line.unit}
                            </span>
                            {line.lineTotal !== null ? (
                              <span className="font-mono-num font-semibold text-slate-900">
                                {formatINR(line.lineTotal)}
                              </span>
                            ) : (
                              <span className="text-orange-700 font-medium">Price unavailable</span>
                            )}
                          </div>
                        ))}
                      </div>

                      {entry.missingItems.length > 0 && (
                        <div className="mt-3 flex items-start gap-1.5 text-xs text-orange-700 bg-orange-50 border border-orange-200 rounded-lg px-2.5 py-1.5">
                          <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                          <span>
                            Unavailable at this shop: {entry.missingItems.join(', ')}
                          </span>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
      </div>
    </div>
  );
}
