import { useState } from 'react';
import { MapPin, MessageCircle, Phone, ShieldCheck, Store } from 'lucide-react';
import type { ShopWithDistance } from '../context/CatalogContext';

interface ShopCardProps {
  shop: ShopWithDistance;
  onViewOnMap?: (shop: ShopWithDistance) => void;
}

export function ShopCard({ shop, onViewOnMap }: ShopCardProps) {
  const [imgFailed, setImgFailed] = useState(false);

  const sanitizedPhone = shop.businessPhone.replace(/[^0-9+]/g, '');
  const whatsappDigits = sanitizedPhone.replace(/^\+/, '');
  const whatsappNumber = whatsappDigits.startsWith('91')
    ? whatsappDigits
    : whatsappDigits.length === 10
      ? `91${whatsappDigits}`
      : whatsappDigits;

  return (
    <article className="bg-white border border-orange-200/80 rounded-2xl overflow-hidden shadow-sm hover:shadow-md hover:border-orange-300 transition-all duration-200 flex flex-col">
      <div className="h-44 bg-amber-50/70 overflow-hidden">
        {shop.photoUrl && !imgFailed ? (
          <img
            src={shop.photoUrl}
            alt={shop.shopName}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-emerald-100 via-amber-50 to-orange-100 flex flex-col items-center justify-center text-green-800 p-4">
            <Store className="w-10 h-10 mb-2 opacity-85" />
            <span className="text-xs font-semibold text-slate-700">{shop.shopName}</span>
          </div>
        )}
      </div>

      <div className="p-5 flex-1 flex flex-col">
        <div className="flex items-center justify-between gap-2 text-xs text-slate-600 mb-1.5">
          <span className="inline-flex items-center gap-1 font-semibold text-green-700">
            <ShieldCheck className="w-4 h-4 shrink-0" />
            Verified Shop
          </span>
          <span className="font-mono-num font-semibold text-orange-700">
            {shop.distanceKm} km away
          </span>
        </div>

        <h3 className="text-lg font-bold text-slate-900">{shop.shopName}</h3>
        <p className="text-xs text-slate-500 mt-0.5">{shop.area}, Chennai</p>

        <div className="mt-3 space-y-1.5 text-sm text-slate-600 flex-1">
          <p className="flex items-start gap-2">
            <MapPin className="w-4 h-4 text-orange-500 shrink-0 mt-0.5" />
            <span>{shop.address}</span>
          </p>
          <p className="flex items-center gap-2 font-mono-num">
            <Phone className="w-4 h-4 text-green-600 shrink-0" />
            <span>{shop.businessPhone}</span>
          </p>
        </div>

        <div className="mt-5 grid grid-cols-3 gap-2">
          <a
            href={`tel:${sanitizedPhone}`}
            className="inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl bg-green-600 text-white text-xs font-semibold hover:bg-green-700 transition-colors whitespace-nowrap"
          >
            <Phone className="w-3.5 h-3.5" />
            <span>Call Now</span>
          </a>

          <a
            href={`https://wa.me/${whatsappNumber}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl bg-orange-500 text-white text-xs font-semibold hover:bg-orange-600 transition-colors whitespace-nowrap"
          >
            <MessageCircle className="w-3.5 h-3.5" />
            <span>WhatsApp</span>
          </a>

          <button
            type="button"
            onClick={() => onViewOnMap?.(shop)}
            className="inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl border border-amber-300 bg-amber-100/80 text-amber-950 text-xs font-semibold hover:bg-amber-200 transition-colors whitespace-nowrap cursor-pointer"
          >
            <MapPin className="w-3.5 h-3.5" />
            <span>View Map</span>
          </button>
        </div>
      </div>
    </article>
  );
}
