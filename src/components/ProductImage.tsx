import { useState } from 'react';
import { ShoppingBag } from 'lucide-react';

interface ProductImageProps {
  src?: string;
  alt: string;
  focalPoint?: string;
  className?: string;
}

export function ProductImage({
  src,
  alt,
  focalPoint = 'center center',
  className = 'w-full aspect-[4/3]',
}: ProductImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`${className} bg-gradient-to-br from-green-50 via-emerald-50 to-amber-50 flex flex-col items-center justify-center text-green-700 p-4`}
      >
        <ShoppingBag className="w-9 h-9 mb-2 opacity-75" />
        <span className="text-xs font-medium text-slate-600 text-center line-clamp-1">{alt}</span>
      </div>
    );
  }

  return (
    <div className={`${className} overflow-hidden bg-slate-100`}>
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        style={{ objectPosition: focalPoint }}
        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
      />
    </div>
  );
}
