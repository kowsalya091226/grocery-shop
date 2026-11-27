import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Check, Clock, Plus, ShieldCheck } from 'lucide-react';
import { formatINR, formatTimestamp } from '../data/initialCatalog';
import { useCatalog } from '../context/CatalogContext';
import type { Product } from '../types/domain';
import { ProductImage } from './ProductImage';

interface ProductCardProps {
  product: Product;
  dataMode?: 'sample' | 'verified';
}

export function ProductCard({ product, dataMode = 'sample' }: ProductCardProps) {
  const navigate = useNavigate();
  const {
    getLowestPriceForProduct,
    getSampleComparisonForProduct,
    addToShoppingList,
  } = useCatalog();
  const [added, setAdded] = useState(false);
  const [adding, setAdding] = useState(false);

  const lowestVerified = getLowestPriceForProduct(product.id);
  const sampleComp = getSampleComparisonForProduct(product.id);

  const handleAdd = async () => {
    if (adding) return;
    setAdding(true);
    try {
      await addToShoppingList(product, 1);
      setAdded(true);
      setTimeout(() => setAdded(false), 1600);
    } finally {
      setAdding(false);
    }
  };

  const showSampleView = dataMode === 'sample' && sampleComp !== null;

  return (
    <article className="group bg-white border border-emerald-200/80 rounded-2xl overflow-hidden shadow-sm hover:shadow-md hover:border-emerald-400 hover:-translate-y-0.5 transition-all duration-200 flex flex-col">
      <div className="relative bg-amber-50/50">
        <ProductImage
          src={product.imageUrl}
          alt={product.name}
          focalPoint={product.imageFocalPoint || 'center center'}
          className="w-full aspect-[4/3]"
        />
        <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2 pointer-events-none">
          <span className="px-2 py-0.5 rounded-md bg-white/95 backdrop-blur-xs text-[11px] font-semibold text-emerald-900 border border-emerald-200 shadow-xs">
            {product.unit}
          </span>
          {showSampleView ? (
            <span className="px-2 py-0.5 rounded-md bg-amber-300/95 text-[10px] font-bold tracking-wide text-amber-950 border border-amber-400 shadow-xs">
              SAMPLE DATA
            </span>
          ) : lowestVerified ? (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-green-600/95 text-[10px] font-bold text-white shadow-xs">
              <ShieldCheck className="w-3 h-3" />
              VERIFIED
            </span>
          ) : null}
        </div>
      </div>

      <div className="p-4 flex-1 flex flex-col">
        <div className="text-xs text-slate-500 flex items-center justify-between gap-1.5">
          <span className="truncate font-medium text-emerald-700">{product.categoryName}</span>
          {showSampleView && sampleComp.savingsAmount > 0 && (
            <span className="font-mono-num text-[11px] font-bold text-orange-600 shrink-0">
              Save {formatINR(sampleComp.savingsAmount)}
            </span>
          )}
        </div>

        <h3 className="mt-1 text-base font-bold text-slate-900 line-clamp-1">
          {product.name}{' '}
          <span className="text-xs font-medium text-slate-500">– {product.unit}</span>
        </h3>

        {showSampleView ? (
          <div className="mt-3 mb-4 space-y-2">
            <div className="grid grid-cols-3 gap-1.5">
              {sampleComp.pricesByShop.map((entry) => (
                <div
                  key={entry.key}
                  className={`rounded-xl px-2 py-1.5 border text-center transition-colors ${
                    entry.isCheapest
                      ? 'bg-emerald-50 border-emerald-500 text-emerald-900'
                      : 'bg-amber-50/50 border-amber-200/80 text-slate-700'
                  }`}
                >
                  <p className="text-[10px] font-semibold truncate">{entry.shopName}</p>
                  <p
                    className={`font-mono-num text-xs mt-0.5 ${
                      entry.isCheapest ? 'font-extrabold text-green-700' : 'font-bold text-slate-900'
                    }`}
                  >
                    {formatINR(entry.price)}
                  </p>
                </div>
              ))}
            </div>

            <div className="rounded-xl bg-emerald-100/70 border border-emerald-300 px-2.5 py-1.5 flex items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-green-800 truncate">
                Cheapest: {sampleComp.cheapestShopName}
              </span>
              <span className="font-mono-num font-extrabold text-green-700 shrink-0">
                {formatINR(sampleComp.cheapestPrice)}
              </span>
            </div>

            <p className="text-[11px] text-slate-500 flex items-center gap-1">
              <Clock className="w-3 h-3 shrink-0" />
              <span className="truncate">Updated: {sampleComp.lastUpdated}</span>
            </p>
          </div>
        ) : (
          <div className="mt-2.5 mb-4 min-h-[4rem] flex flex-col justify-center">
            {lowestVerified ? (
              <div>
                <div className="flex items-baseline gap-1.5">
                  <span className="font-mono-num text-lg font-bold text-green-700">
                    {formatINR(lowestVerified.price.price)}
                  </span>
                  <span className="text-xs text-slate-500">/ {lowestVerified.price.unit}</span>
                </div>
                <p className="text-xs text-slate-600 truncate">
                  Verified: {lowestVerified.shop.shopName} ({lowestVerified.shop.distanceKm} km)
                </p>
                <p className="text-[11px] text-slate-400 flex items-center gap-1 mt-0.5">
                  <Clock className="w-3 h-3 shrink-0" />
                  <span>{formatTimestamp(lowestVerified.price.updatedAt)}</span>
                </p>
              </div>
            ) : (
              <p className="text-sm font-medium text-slate-400">
                No verified real-shop price yet.
              </p>
            )}
          </div>
        )}

        <div className="mt-auto grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => navigate(`/compare/${product.id}`)}
            className="inline-flex items-center justify-center gap-1 px-3 py-2 rounded-lg border border-green-600 text-green-700 text-xs font-semibold hover:bg-green-50 transition-colors whitespace-nowrap cursor-pointer"
          >
            <span>Compare</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={handleAdd}
            disabled={adding}
            className={`inline-flex items-center justify-center gap-1 px-3 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              added
                ? 'bg-orange-500 text-white'
                : 'bg-green-600 text-white hover:bg-green-700'
            }`}
          >
            {added ? (
              <>
                <Check className="w-3.5 h-3.5" />
                <span>Added</span>
              </>
            ) : (
              <>
                <Plus className="w-3.5 h-3.5" />
                <span>Add to List</span>
              </>
            )}
          </button>
        </div>
      </div>
    </article>
  );
}
