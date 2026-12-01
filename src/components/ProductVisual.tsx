import { useState } from 'react';
import {
  Bike,
  Cpu,
  Package,
  Shirt,
  Sofa,
  UtensilsCrossed,
} from 'lucide-react';
import { ListingCategory } from '../types/marketplace';

interface ProductVisualProps {
  imageUrl: string;
  title: string;
  category: ListingCategory;
  className?: string;
}

function getCategoryIcon(category: ListingCategory) {
  switch (category) {
    case 'Elektronik':
      return Cpu;
    case 'Perabot & Asrama':
      return Sofa;
    case 'Sepeda & Kendaraan':
      return Bike;
    case 'Pakaian Musim Dingin':
      return Shirt;
    case 'Bahan & Masakan Indo':
      return UtensilsCrossed;
    default:
      return Package;
  }
}

export function ProductVisual({
  imageUrl,
  title,
  category,
  className = '',
}: ProductVisualProps) {
  const [failed, setFailed] = useState(false);
  const Icon = getCategoryIcon(category);
  const showFallback = !imageUrl || failed;

  if (showFallback) {
    return (
      <div
        className={`w-full h-full bg-gradient-to-br from-slate-100 via-slate-50 to-slate-200/70 dark:from-slate-800 dark:via-slate-900 dark:to-slate-800 flex flex-col items-center justify-center p-6 text-center select-none ${className}`}
      >
        <div className="w-12 h-12 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-600 dark:text-slate-300 mb-3">
          <Icon className="w-5 h-5" strokeWidth={1.75} />
        </div>
        <span className="text-[11px] uppercase tracking-wider font-medium text-slate-500 dark:text-slate-400">
          {category}
        </span>
        <span className="mt-1 text-xs font-medium text-slate-700 dark:text-slate-200 line-clamp-1 max-w-[200px]">
          {title}
        </span>
      </div>
    );
  }

  return (
    <img
      src={imageUrl}
      alt={title}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`w-full h-full object-cover ${className}`}
    />
  );
}
