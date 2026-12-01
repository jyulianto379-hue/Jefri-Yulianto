import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Upload, X } from 'lucide-react';
import { useMarketplace } from '../context/MarketplaceContext';
import { FIELD_LIMITS, compressImageFile } from '../lib/validation';
import {
  CATEGORIES,
  CONDITIONS,
  DELIVERY_METHODS,
  DeliveryMethod,
  Listing,
  ListingCategory,
  ListingCondition,
  PRESET_IMAGES,
  SLOVAK_CITIES,
  SlovakCity,
} from '../types/marketplace';
import { ProductVisual } from './ProductVisual';

interface CreateListingModalProps {
  isOpen: boolean;
  editingListing?: Listing | null;
  onClose: () => void;
  onSuccess: (message: string) => void;
}

export function CreateListingModal({
  isOpen,
  editingListing,
  onClose,
  onSuccess,
}: CreateListingModalProps) {
  const { publicProfile, createListing, updateListing } = useMarketplace();

  const [title, setTitle] = useState('');
  const [priceEur, setPriceEur] = useState('');
  const [negotiable, setNegotiable] = useState(true);
  const [category, setCategory] = useState<ListingCategory>('Elektronik');
  const [condition, setCondition] = useState<ListingCondition>('Seperti Baru');
  const [city, setCity] = useState<SlovakCity>(publicProfile?.city || 'Bratislava');
  const [deliveryMethod, setDeliveryMethod] =
    useState<DeliveryMethod>('COD atau Packeta');
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [imageBusy, setImageBusy] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    if (editingListing) {
      setTitle(editingListing.title);
      setPriceEur(String(editingListing.priceEur));
      setNegotiable(editingListing.negotiable);
      setCategory(editingListing.category);
      setCondition(editingListing.condition);
      setCity(editingListing.city);
      setDeliveryMethod(editingListing.deliveryMethod);
      setDescription(editingListing.description);
      setImageUrl(editingListing.imageUrl);
    } else {
      setTitle('');
      setPriceEur('');
      setNegotiable(true);
      setCategory('Elektronik');
      setCondition('Seperti Baru');
      setCity(publicProfile?.city || 'Bratislava');
      setDeliveryMethod('COD atau Packeta');
      setDescription('');
      setImageUrl('');
    }
  }, [editingListing, isOpen, publicProfile?.city]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setImageBusy(true);
    try {
      const compressed = await compressImageFile(file);
      setImageUrl(compressed);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memproses foto.');
    } finally {
      setImageBusy(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedTitle = title.trim();
    const trimmedDesc = description.trim();
    const parsedPrice = Number(priceEur);

    if (
      trimmedTitle.length < FIELD_LIMITS.listingTitle.min ||
      trimmedTitle.length > FIELD_LIMITS.listingTitle.max
    ) {
      setError(
        `Judul barang harus ${FIELD_LIMITS.listingTitle.min}–${FIELD_LIMITS.listingTitle.max} karakter.`,
      );
      return;
    }

    if (Number.isNaN(parsedPrice) || parsedPrice < 0 || parsedPrice > 50000) {
      setError('Harga harus antara €0 dan €50.000.');
      return;
    }

    if (
      trimmedDesc.length < FIELD_LIMITS.listingDescription.min ||
      trimmedDesc.length > FIELD_LIMITS.listingDescription.max
    ) {
      setError(
        `Deskripsi harus ${FIELD_LIMITS.listingDescription.min}–${FIELD_LIMITS.listingDescription.max} karakter.`,
      );
      return;
    }

    setSubmitting(true);
    try {
      if (editingListing) {
        await updateListing(editingListing.id, {
          title: trimmedTitle,
          description: trimmedDesc,
          priceEur: parsedPrice,
          negotiable,
          category,
          condition,
          city,
          deliveryMethod,
          imageUrl,
        });
        onSuccess('Iklan berhasil diperbarui.');
      } else {
        await createListing({
          title: trimmedTitle,
          description: trimmedDesc,
          priceEur: parsedPrice,
          negotiable,
          category,
          condition,
          city,
          deliveryMethod,
          imageUrl,
        });
        onSuccess('Iklan berhasil diterbitkan ke katalog.');
      }
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Gagal menyimpan iklan. Coba lagi.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="create-modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={onClose}
          className="fixed inset-0 z-50 bg-slate-900/50 dark:bg-black/75 backdrop-blur-sm flex items-end md:items-center justify-center md:p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-labelledby="listing-modal-title"
        >
          <motion.div
            initial={{ y: 36, scale: 0.98, opacity: 0 }}
            animate={{ y: 0, scale: 1, opacity: 1 }}
            exit={{ y: 28, scale: 0.98, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 360, damping: 32 }}
            onClick={(e) => e.stopPropagation()}
            className="bg-white dark:bg-slate-900 border-t md:border border-slate-200 dark:border-slate-800 rounded-t-3xl md:rounded-2xl w-full max-w-2xl max-h-[92dvh] md:my-8 overflow-hidden shadow-2xl flex flex-col"
          >
            <div className="md:hidden pt-2.5 pb-1 flex justify-center shrink-0">
              <span className="w-10 h-1.5 rounded-full bg-slate-300 dark:bg-slate-700" />
            </div>

            <div className="px-5 sm:px-6 py-3 sm:py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4 shrink-0">
              <h2
                id="listing-modal-title"
                className="text-lg font-semibold text-slate-900 dark:text-slate-100"
              >
                {editingListing ? 'Edit Iklan Barang' : 'Pasang Iklan Barang'}
              </h2>
              <motion.button
                type="button"
                whileTap={{ scale: 0.9 }}
                onClick={onClose}
                aria-label="Tutup form iklan"
                className="w-11 h-11 rounded-xl text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center transition-colors"
              >
                <X className="w-5 h-5" />
              </motion.button>
            </div>

            <form
              onSubmit={handleSubmit}
              className="p-5 sm:p-6 space-y-5 overflow-y-auto flex-1 pb-safe"
            >
              {error && (
                <div className="p-3.5 rounded-xl bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-900 text-sm text-red-800 dark:text-red-200">
                  {error}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2">
                  <label
                    htmlFor="listing-title"
                    className="block text-sm font-medium text-slate-800 dark:text-slate-200 mb-1.5"
                  >
                    Nama Barang
                  </label>
                  <input
                    id="listing-title"
                    type="text"
                    required
                    maxLength={FIELD_LIMITS.listingTitle.max}
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Mis. Sepeda Lipat 8-Speed / Rice Cooker 1.2L"
                    className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1D4ED8] focus:border-transparent"
                  />
                </div>

                <div>
                  <label
                    htmlFor="listing-price"
                    className="block text-sm font-medium text-slate-800 dark:text-slate-200 mb-1.5"
                  >
                    Harga (€ EUR)
                  </label>
                  <input
                    id="listing-price"
                    type="number"
                    required
                    min={0}
                    max={50000}
                    step="0.5"
                    value={priceEur}
                    onChange={(e) => setPriceEur(e.target.value)}
                    placeholder="45"
                    className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1D4ED8] focus:border-transparent"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="listing-category"
                    className="block text-sm font-medium text-slate-800 dark:text-slate-200 mb-1.5"
                  >
                    Kategori
                  </label>
                  <select
                    id="listing-category"
                    value={category}
                    onChange={(e) => setCategory(e.target.value as ListingCategory)}
                    className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                  >
                    {CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="listing-city"
                    className="block text-sm font-medium text-slate-800 dark:text-slate-200 mb-1.5"
                  >
                    Kota di Slovakia
                  </label>
                  <select
                    id="listing-city"
                    value={city}
                    onChange={(e) => setCity(e.target.value as SlovakCity)}
                    className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                  >
                    {SLOVAK_CITIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="listing-condition"
                    className="block text-sm font-medium text-slate-800 dark:text-slate-200 mb-1.5"
                  >
                    Kondisi Barang
                  </label>
                  <select
                    id="listing-condition"
                    value={condition}
                    onChange={(e) =>
                      setCondition(e.target.value as ListingCondition)
                    }
                    className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                  >
                    {CONDITIONS.map((cond) => (
                      <option key={cond} value={cond}>
                        {cond}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="listing-delivery"
                    className="block text-sm font-medium text-slate-800 dark:text-slate-200 mb-1.5"
                  >
                    Metode Serah Terima
                  </label>
                  <select
                    id="listing-delivery"
                    value={deliveryMethod}
                    onChange={(e) =>
                      setDeliveryMethod(e.target.value as DeliveryMethod)
                    }
                    className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                  >
                    {DELIVERY_METHODS.map((dm) => (
                      <option key={dm} value={dm}>
                        {dm}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <label className="inline-flex items-center gap-2.5 text-sm text-slate-700 dark:text-slate-300 cursor-pointer select-none min-h-[36px]">
                <input
                  type="checkbox"
                  checked={negotiable}
                  onChange={(e) => setNegotiable(e.target.checked)}
                  className="w-4 h-4 rounded border-slate-300 dark:border-slate-700 text-[#1D4ED8] focus:ring-[#1D4ED8]"
                />
                Harga masih bisa dinegosiasikan (Nego)
              </label>

              <div>
                <label
                  htmlFor="listing-desc"
                  className="block text-sm font-medium text-slate-800 dark:text-slate-200 mb-1.5"
                >
                  Deskripsi Barang
                </label>
                <textarea
                  id="listing-desc"
                  required
                  rows={3}
                  maxLength={FIELD_LIMITS.listingDescription.max}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Jelaskan kondisi barang, kelengkapan, lokasi ketemuan (mis. stasiun/asrama), atau estimasi ongkir Packeta."
                  className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                />
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between gap-4">
                  <span className="text-sm font-medium text-slate-800 dark:text-slate-200">
                    Foto Barang (Opsional)
                  </span>
                  {imageUrl && (
                    <button
                      type="button"
                      onClick={() => setImageUrl('')}
                      className="text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white underline"
                    >
                      Hapus Foto
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-start">
                  <div className="aspect-[4/3] rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800">
                    <ProductVisual
                      imageUrl={imageUrl}
                      title={title || 'Pratinjau Barang'}
                      category={category}
                    />
                  </div>

                  <div className="sm:col-span-2 space-y-3">
                    <label className="min-h-[44px] flex items-center justify-center gap-2 px-4 py-2.5 border border-dashed border-slate-300 dark:border-slate-700 rounded-xl text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer transition-colors">
                      <Upload className="w-4 h-4" />
                      <span>
                        {imageBusy ? 'Memproses foto...' : 'Unggah Foto dari Perangkat'}
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleFileChange}
                        className="sr-only"
                        disabled={imageBusy}
                      />
                    </label>

                    <div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mb-1.5">
                        Atau pilih foto contoh cepat:
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {PRESET_IMAGES.map((preset) => (
                          <button
                            key={preset.path}
                            type="button"
                            onClick={() => setImageUrl(preset.path)}
                            className={`min-h-[34px] px-2.5 py-1 text-xs rounded-lg border transition-colors whitespace-nowrap ${
                              imageUrl === preset.path
                                ? 'bg-[#1D4ED8] border-[#1D4ED8] text-white'
                                : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
                            }`}
                          >
                            {preset.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="min-h-[44px] px-4 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors whitespace-nowrap"
                >
                  Batal
                </button>
                <motion.button
                  type="submit"
                  whileTap={{ scale: 0.97 }}
                  disabled={submitting || imageBusy}
                  className="min-h-[44px] flex-1 sm:flex-initial px-5 py-2.5 text-sm font-medium text-white bg-[#1D4ED8] rounded-xl hover:bg-[#1E40AF] disabled:opacity-60 transition-colors whitespace-nowrap"
                >
                  {submitting
                    ? 'Menyimpan...'
                    : editingListing
                      ? 'Simpan Perubahan'
                      : 'Terbitkan Iklan'}
                </motion.button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
