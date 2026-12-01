import { motion } from 'motion/react';
import { Bookmark } from 'lucide-react';
import { formatEuro } from '../lib/validation';
import { Listing } from '../types/marketplace';
import { ProductVisual } from './ProductVisual';

interface ListingCardProps {
  listing: Listing;
  index?: number;
  isFavorite: boolean;
  onSelect: (listing: Listing) => void;
  onToggleFavorite: (listing: Listing) => void;
}

export function ListingCard({
  listing,
  index = 0,
  isFavorite,
  onSelect,
  onToggleFavorite,
}: ListingCardProps) {
  const statusLabel =
    listing.status !== 'Tersedia'
      ? listing.status
      : listing.negotiable
        ? 'Nego'
        : listing.condition;

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: 0.24,
        delay: Math.min(index * 0.035, 0.22),
        ease: [0.16, 1, 0.3, 1],
      }}
      whileTap={{ scale: 0.985 }}
      className="group bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden transition-[box-shadow,border-color,transform] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-0.5 hover:border-slate-300 dark:hover:border-slate-700 hover:shadow-lg hover:shadow-slate-900/5 dark:hover:shadow-black/40 flex flex-col"
    >
      <div className="relative aspect-[4/3] bg-slate-100 dark:bg-slate-800 overflow-hidden">
        <button
          type="button"
          onClick={() => onSelect(listing)}
          className="w-full h-full block text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] focus-visible:ring-inset"
          aria-label={`Lihat detail ${listing.title}`}
        >
          <ProductVisual
            imageUrl={listing.imageUrl}
            title={listing.title}
            category={listing.category}
            className="transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.04]"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-black/30 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-200"
          />
        </button>

        {!listing.isShowcase && (
          <motion.button
            type="button"
            whileTap={{ scale: 0.84 }}
            onClick={(e) => {
              e.stopPropagation();
              onToggleFavorite(listing);
            }}
            aria-label={
              isFavorite ? `Hapus ${listing.title} dari favorit` : `Simpan ${listing.title}`
            }
            className={`absolute top-2 right-2 sm:top-3 sm:right-3 w-9 h-9 sm:w-10 sm:h-10 rounded-xl border flex items-center justify-center transition-colors shadow-xs backdrop-blur-xs focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] ${
              isFavorite
                ? 'bg-[#1D4ED8] border-[#1D4ED8] text-white'
                : 'bg-white/90 dark:bg-slate-900/85 border-slate-200/80 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Bookmark
              className="w-4 h-4"
              fill={isFavorite ? 'currentColor' : 'none'}
              strokeWidth={1.8}
            />
          </motion.button>
        )}
      </div>

      <button
        type="button"
        onClick={() => onSelect(listing)}
        className="p-3 sm:p-4 flex-1 flex flex-col justify-between text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] focus-visible:ring-inset"
      >
        <div>
          <p className="text-[10px] sm:text-[11px] uppercase tracking-wider font-medium text-slate-500 dark:text-slate-400 truncate">
            {listing.category} · {listing.city}
          </p>
          <h3 className="mt-1 sm:mt-1.5 text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100 leading-snug line-clamp-2 sm:line-clamp-1">
            {listing.title}
          </h3>
        </div>

        <div className="mt-3 sm:mt-4 pt-2.5 sm:pt-3 border-t border-slate-100 dark:border-slate-800 flex items-baseline justify-between gap-2">
          <span className="font-mono tabular-nums text-sm sm:text-[15px] font-semibold text-slate-900 dark:text-slate-100">
            {formatEuro(listing.priceEur)}
          </span>
          <span
            className={`text-[11px] sm:text-xs font-medium whitespace-nowrap truncate ${
              listing.status === 'Terjual'
                ? 'text-slate-400 dark:text-slate-500 line-through'
                : listing.status === 'Dipesan'
                  ? 'text-amber-700 dark:text-amber-400'
                  : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            {statusLabel}
          </span>
        </div>
      </button>
    </motion.article>
  );
}
