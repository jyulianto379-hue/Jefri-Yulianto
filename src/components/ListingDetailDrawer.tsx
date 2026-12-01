import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Bookmark,
  MessageSquare,
  Pencil,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import { useMarketplace } from '../context/MarketplaceContext';
import {
  FIELD_LIMITS,
  formatEuro,
  formatRelativeDate,
} from '../lib/validation';
import {
  LISTING_STATUSES,
  Listing,
  ListingStatus,
  ORDER_DELIVERY_METHODS,
  OrderDeliveryMethod,
} from '../types/marketplace';
import { ProductVisual } from './ProductVisual';

interface ListingDetailDrawerProps {
  listing: Listing | null;
  onClose: () => void;
  onOpenChat: (chatId: string) => void;
  onEditListing: (listing: Listing) => void;
  onRequireAuth: () => void;
  onNotify: (msg: string) => void;
}

export function ListingDetailDrawer({
  listing,
  onClose,
  onOpenChat,
  onEditListing,
  onRequireAuth,
  onNotify,
}: ListingDetailDrawerProps) {
  const {
    user,
    publicProfile,
    privateInfo,
    favoriteIds,
    toggleFavorite,
    createOrder,
    openOrCreateChat,
    updateListing,
    deleteListing,
  } = useMarketplace();

  const [orderOpen, setOrderOpen] = useState(false);
  const [buyerName, setBuyerName] = useState('');
  const [buyerPhone, setBuyerPhone] = useState('');
  const [city, setCity] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [deliveryMethod, setDeliveryMethod] =
    useState<OrderDeliveryMethod>('COD / Ketemuan');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (!listing) return;
    setOrderOpen(false);
    setError(null);
    setConfirmDelete(false);
    setBuyerName(publicProfile?.displayName || user?.displayName || '');
    setBuyerPhone(privateInfo?.whatsapp || '');
    setCity(publicProfile?.city || listing.city);
    setPostalCode(privateInfo?.postalCode || '');
    setDeliveryMethod(
      listing.deliveryMethod === 'Packeta / Zásielkovňa'
        ? 'Packeta / Zásielkovňa'
        : 'COD / Ketemuan',
    );
    setNote(privateInfo?.defaultPickupNote || '');
  }, [listing, privateInfo, publicProfile, user]);

  useEffect(() => {
    if (!listing) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [listing, onClose]);

  const isOwner = Boolean(listing && user && user.uid === listing.sellerId);
  const isFav = Boolean(listing && favoriteIds.has(listing.id));
  const isShowcase = Boolean(listing?.isShowcase);

  const handleFavorite = async () => {
    if (!listing) return;
    if (isShowcase) {
      onNotify('Iklan contoh tampilan. Masuk dan pasang iklan asli untuk bertransaksi.');
      return;
    }
    if (!user) {
      onRequireAuth();
      return;
    }
    try {
      await toggleFavorite(listing.id);
      onNotify(
        isFav ? 'Dihapus dari daftar simpan.' : 'Barang disimpan ke favorit.',
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan.');
    }
  };

  const handleStartChat = async () => {
    if (!listing) return;
    if (isShowcase) {
      onNotify('Iklan contoh tampilan. Pasang atau pilih iklan anggota untuk chat.');
      return;
    }
    if (!user) {
      onRequireAuth();
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const chatId = await openOrCreateChat(listing);
      onClose();
      onOpenChat(chatId);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal membuka chat.');
    } finally {
      setBusy(false);
    }
  };

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!listing) return;
    if (!user) {
      onRequireAuth();
      return;
    }
    setError(null);

    if (buyerName.trim().length < 1) {
      setError('Nama lengkap wajib diisi.');
      return;
    }
    if (buyerPhone.trim().length < FIELD_LIMITS.orderPhone.min) {
      setError('Nomor WhatsApp atau telepon Slovakia wajib diisi.');
      return;
    }
    if (city.trim().length < FIELD_LIMITS.orderCity.min) {
      setError('Kota pengiriman/ketemuan wajib diisi.');
      return;
    }
    if (postalCode.trim().length < FIELD_LIMITS.orderPostalCode.min) {
      setError('Kode pos (PSČ) Slovakia wajib diisi, mis. 82101.');
      return;
    }

    setBusy(true);
    try {
      await createOrder({
        listing,
        buyerName,
        buyerPhone,
        city,
        postalCode,
        deliveryMethod,
        note,
      });
      setOrderOpen(false);
      onNotify('Pesanan berhasil dikirim ke penjual. Pantau statusnya di menu Pesanan.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengirim pesanan.');
    } finally {
      setBusy(false);
    }
  };

  const handleStatusChange = async (newStatus: ListingStatus) => {
    if (!listing) return;
    setBusy(true);
    setError(null);
    try {
      await updateListing(listing.id, { status: newStatus });
      onNotify(`Status barang diubah menjadi ${newStatus}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengubah status.');
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    if (!listing) return;
    setBusy(true);
    setError(null);
    try {
      await deleteListing(listing.id);
      onNotify('Iklan berhasil dihapus.');
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menghapus iklan.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <AnimatePresence>
      {listing && (
        <motion.div
          key="pdp-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={onClose}
          className="fixed inset-0 z-50 bg-slate-900/50 dark:bg-black/75 backdrop-blur-sm flex items-end md:items-stretch justify-end"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pdp-title"
        >
          <motion.div
            key={listing.id}
            initial={{ y: 40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 32, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 360, damping: 32 }}
            onClick={(e) => e.stopPropagation()}
            className="bg-white dark:bg-slate-900 w-full md:max-w-2xl max-h-[92dvh] md:max-h-none md:h-full rounded-t-3xl md:rounded-none md:border-l border-t md:border-t-0 border-slate-200 dark:border-slate-800 flex flex-col overflow-hidden shadow-2xl"
          >
            {/* Mobile Drag Handle */}
            <div className="md:hidden pt-2.5 pb-1 flex justify-center shrink-0">
              <span className="w-10 h-1.5 rounded-full bg-slate-300 dark:bg-slate-700" />
            </div>

            <div className="sticky top-0 z-10 bg-white/95 dark:bg-slate-900/95 backdrop-blur border-b border-slate-200 dark:border-slate-800 px-5 sm:px-6 py-3 sm:py-4 flex items-center justify-between gap-4 shrink-0">
              <div className="min-w-0">
                <p className="text-xs uppercase tracking-wider font-medium text-slate-500 dark:text-slate-400 truncate">
                  {listing.category} · {listing.city}
                </p>
              </div>
              <motion.button
                type="button"
                whileTap={{ scale: 0.9 }}
                onClick={onClose}
                aria-label="Tutup detail barang"
                className="w-11 h-11 rounded-xl text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center transition-colors shrink-0"
              >
                <X className="w-5 h-5" />
              </motion.button>
            </div>

            <div className="p-5 sm:p-6 space-y-5 sm:space-y-6 flex-1 overflow-y-auto">
              <div className="aspect-[4/3] rounded-2xl overflow-hidden bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-800">
                <ProductVisual
                  imageUrl={listing.imageUrl}
                  title={listing.title}
                  category={listing.category}
                />
              </div>

              {error && (
                <div className="p-3.5 rounded-xl bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-900 text-sm text-red-800 dark:text-red-200">
                  {error}
                </div>
              )}

              {/* Contiguous Purchase Module */}
              <div className="border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 bg-slate-50/70 dark:bg-slate-950/60 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3 sm:gap-4">
                  <div className="space-y-1 max-w-md">
                    <h2
                      id="pdp-title"
                      className="text-lg sm:text-xl font-semibold text-slate-900 dark:text-slate-100 leading-snug"
                    >
                      {listing.title}
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Penjual: <span className="font-medium text-slate-700 dark:text-slate-200">{listing.sellerName}</span>
                      <span aria-hidden="true"> · </span>
                      <span>{formatRelativeDate(listing.createdAt)}</span>
                    </p>
                  </div>
                  <div className="sm:text-right">
                    <p className="font-mono tabular-nums text-2xl font-semibold text-slate-900 dark:text-slate-100">
                      {formatEuro(listing.priceEur)}
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                      {listing.negotiable ? 'Bisa Nego' : 'Harga Pas'}
                      <span aria-hidden="true"> · </span>
                      <span
                        className={
                          listing.status === 'Tersedia'
                            ? 'text-emerald-700 dark:text-emerald-400 font-medium'
                            : listing.status === 'Dipesan'
                              ? 'text-amber-700 dark:text-amber-400 font-medium'
                              : 'text-slate-500 dark:text-slate-400 font-medium'
                        }
                      >
                        {listing.status}
                      </span>
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-3 border-t border-slate-200/80 dark:border-slate-800 text-xs">
                  <div>
                    <span className="block text-slate-500 dark:text-slate-400">Kondisi</span>
                    <span className="font-medium text-slate-900 dark:text-slate-100">{listing.condition}</span>
                  </div>
                  <div>
                    <span className="block text-slate-500 dark:text-slate-400">Lokasi</span>
                    <span className="font-medium text-slate-900 dark:text-slate-100">{listing.city}</span>
                  </div>
                  <div className="col-span-2 sm:col-span-1">
                    <span className="block text-slate-500 dark:text-slate-400">Pengiriman</span>
                    <span className="font-medium text-slate-900 dark:text-slate-100">
                      {listing.deliveryMethod}
                    </span>
                  </div>
                </div>

                {isShowcase ? (
                  <div className="pt-3 border-t border-slate-200/80 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300">
                    Iklan contoh katalog komunitas PMI Slovakia. Klik{' '}
                    <span className="font-medium text-slate-900 dark:text-slate-100">Pasang Iklan</span> di
                    bagian atas untuk mulai menjual barang Anda sendiri.
                  </div>
                ) : isOwner ? (
                  <div className="pt-3 border-t border-slate-200/80 dark:border-slate-800 space-y-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs text-slate-500 dark:text-slate-400 mr-1">Status:</span>
                      {LISTING_STATUSES.map((st) => (
                        <button
                          key={st}
                          type="button"
                          disabled={busy || listing.status === 'Terjual'}
                          onClick={() => handleStatusChange(st)}
                          className={`min-h-[38px] px-3 py-1.5 text-xs font-medium rounded-lg border transition-all active:scale-[0.97] whitespace-nowrap ${
                            listing.status === st
                              ? 'bg-slate-900 dark:bg-slate-100 border-slate-900 dark:border-slate-100 text-white dark:text-slate-900'
                              : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50'
                          }`}
                        >
                          {st}
                        </button>
                      ))}
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5">
                      {listing.status !== 'Terjual' && (
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onEditListing(listing);
                          }}
                          className="min-h-[42px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-800 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-all active:scale-[0.97] whitespace-nowrap"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          Edit Iklan
                        </button>
                      )}

                      {!confirmDelete ? (
                        <button
                          type="button"
                          onClick={() => setConfirmDelete(true)}
                          className="min-h-[42px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-red-700 dark:text-red-400 bg-white dark:bg-slate-900 border border-red-200 dark:border-red-900/70 rounded-xl hover:bg-red-50 dark:hover:bg-red-950/50 transition-all active:scale-[0.97] whitespace-nowrap"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Hapus Iklan
                        </button>
                      ) : (
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={busy}
                            onClick={handleDelete}
                            className="min-h-[42px] px-3.5 py-2 text-xs font-medium text-white bg-red-600 rounded-xl hover:bg-red-700 transition-colors whitespace-nowrap"
                          >
                            Konfirmasi Hapus
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDelete(false)}
                            className="min-h-[42px] px-3 py-2 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white whitespace-nowrap"
                          >
                            Batal
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="hidden md:flex pt-3 border-t border-slate-200/80 dark:border-slate-800 flex-wrap items-center gap-2.5">
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.97 }}
                      disabled={busy || listing.status !== 'Tersedia'}
                      onClick={() => {
                        if (!user) {
                          onRequireAuth();
                          return;
                        }
                        setOrderOpen((prev) => !prev);
                      }}
                      className="flex-1 min-w-[160px] inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-[#1D4ED8] rounded-xl hover:bg-[#1E40AF] disabled:opacity-50 transition-colors whitespace-nowrap"
                    >
                      <ShoppingBag className="w-4 h-4" />
                      {listing.status === 'Tersedia'
                        ? 'Pesan / COD'
                        : `Status: ${listing.status}`}
                    </motion.button>

                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.97 }}
                      disabled={busy}
                      onClick={handleStartChat}
                      className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-800 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
                    >
                      <MessageSquare className="w-4 h-4" />
                      Chat Penjual
                    </motion.button>

                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.88 }}
                      onClick={handleFavorite}
                      aria-label={isFav ? 'Hapus dari favorit' : 'Simpan ke favorit'}
                      className={`w-11 h-11 rounded-xl border flex items-center justify-center transition-colors shrink-0 ${
                        isFav
                          ? 'bg-[#1D4ED8] border-[#1D4ED8] text-white'
                          : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      <Bookmark
                        className="w-4 h-4"
                        fill={isFav ? 'currentColor' : 'none'}
                      />
                    </motion.button>
                  </div>
                )}
              </div>

              {/* Inline COD / Packeta Order Form */}
              <AnimatePresence>
                {orderOpen && !isOwner && !isShowcase && (
                  <motion.form
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.2 }}
                    onSubmit={handleSubmitOrder}
                    className="border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 bg-white dark:bg-slate-950/60 space-y-4"
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                        Formulir Pemesanan & Serah Terima
                      </h3>
                      <span className="font-mono tabular-nums text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {formatEuro(listing.priceEur)}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div>
                        <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                          Nama Pembeli
                        </label>
                        <input
                          type="text"
                          required
                          maxLength={80}
                          value={buyerName}
                          onChange={(e) => setBuyerName(e.target.value)}
                          className="w-full px-3 py-2.5 text-sm bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                          No. WhatsApp / Telp Slovakia
                        </label>
                        <input
                          type="tel"
                          required
                          maxLength={FIELD_LIMITS.orderPhone.max}
                          value={buyerPhone}
                          onChange={(e) => setBuyerPhone(e.target.value)}
                          placeholder="+421 9xx xxx xxx"
                          className="w-full px-3 py-2.5 text-sm bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                      <div>
                        <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                          Kota
                        </label>
                        <input
                          type="text"
                          required
                          maxLength={FIELD_LIMITS.orderCity.max}
                          value={city}
                          onChange={(e) => setCity(e.target.value)}
                          placeholder="Bratislava"
                          className="w-full px-3 py-2.5 text-sm bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                          Kode Pos (PSČ)
                        </label>
                        <input
                          type="text"
                          required
                          maxLength={FIELD_LIMITS.orderPostalCode.max}
                          value={postalCode}
                          onChange={(e) => setPostalCode(e.target.value)}
                          placeholder="821 01"
                          className="w-full px-3 py-2.5 text-sm font-mono bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                          Metode
                        </label>
                        <select
                          value={deliveryMethod}
                          onChange={(e) =>
                            setDeliveryMethod(e.target.value as OrderDeliveryMethod)
                          }
                          className="w-full px-3 py-2.5 text-sm border border-slate-300 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                        >
                          {ORDER_DELIVERY_METHODS.map((dm) => (
                            <option key={dm} value={dm}>
                              {dm}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                        Catatan Titik COD / Z-BOX Packeta (Opsional)
                      </label>
                      <input
                        type="text"
                        maxLength={FIELD_LIMITS.orderNoteMax}
                        value={note}
                        onChange={(e) => setNote(e.target.value)}
                        placeholder="Mis. Ketemuan di Hlavná stanica jam 17.00 atau Z-BOX Tesco"
                        className="w-full px-3 py-2.5 text-sm bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                      />
                    </div>

                    <div className="flex items-center justify-end gap-2.5 pt-1">
                      <button
                        type="button"
                        onClick={() => setOrderOpen(false)}
                        className="min-h-[40px] px-4 py-2 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                      >
                        Batal
                      </button>
                      <button
                        type="submit"
                        disabled={busy}
                        className="min-h-[40px] px-4 py-2 text-xs font-medium text-white bg-[#1D4ED8] rounded-xl hover:bg-[#1E40AF] disabled:opacity-60 transition-all active:scale-[0.97]"
                      >
                        {busy ? 'Mengirim...' : 'Kirim Pesanan'}
                      </button>
                    </div>
                  </motion.form>
                )}
              </AnimatePresence>

              {/* Description */}
              <div className="space-y-2 pb-2">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Deskripsi & Detail Barang
                </h3>
                <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-line">
                  {listing.description}
                </p>
              </div>
            </div>

            {/* Mobile Sticky Thumb-Zone Action Bar */}
            {!isShowcase && !isOwner && (
              <div className="md:hidden border-t border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur px-4 py-3 pb-safe flex items-center gap-2 shrink-0">
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.88 }}
                  onClick={handleFavorite}
                  aria-label={isFav ? 'Hapus dari favorit' : 'Simpan ke favorit'}
                  className={`w-12 h-12 rounded-xl border flex items-center justify-center transition-colors shrink-0 ${
                    isFav
                      ? 'bg-[#1D4ED8] border-[#1D4ED8] text-white'
                      : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  <Bookmark
                    className="w-5 h-5"
                    fill={isFav ? 'currentColor' : 'none'}
                  />
                </motion.button>

                <motion.button
                  type="button"
                  whileTap={{ scale: 0.96 }}
                  disabled={busy}
                  onClick={handleStartChat}
                  className="h-12 px-4 inline-flex items-center justify-center gap-2 text-sm font-medium text-slate-800 dark:text-slate-100 bg-slate-100 dark:bg-slate-800 rounded-xl transition-colors whitespace-nowrap shrink-0"
                >
                  <MessageSquare className="w-4 h-4" />
                  <span>Chat</span>
                </motion.button>

                <motion.button
                  type="button"
                  whileTap={{ scale: 0.96 }}
                  disabled={busy || listing.status !== 'Tersedia'}
                  onClick={() => {
                    if (!user) {
                      onRequireAuth();
                      return;
                    }
                    setOrderOpen((prev) => !prev);
                  }}
                  className="flex-1 h-12 inline-flex items-center justify-center gap-2 px-4 text-sm font-medium text-white bg-[#1D4ED8] rounded-xl hover:bg-[#1E40AF] disabled:opacity-50 transition-colors whitespace-nowrap"
                >
                  <ShoppingBag className="w-4 h-4" />
                  <span>
                    {listing.status === 'Tersedia'
                      ? orderOpen
                        ? 'Tutup Form'
                        : 'Pesan / COD'
                      : listing.status}
                  </span>
                </motion.button>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
