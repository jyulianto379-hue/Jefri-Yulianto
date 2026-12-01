import { useMemo, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import {
  MessageSquare,
  Search,
  ShoppingBag,
  Store,
  User,
  X,
} from 'lucide-react';
import { CreateListingModal } from './components/CreateListingModal';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ListingCard } from './components/ListingCard';
import { ListingDetailDrawer } from './components/ListingDetailDrawer';
import {
  OfflineIndicator,
  PWAInstallButton,
} from './components/PWAInstallButton';
import { ThemeSwitch } from './components/ThemeSwitch';
import { WorkspaceDrawer, WorkspaceTab } from './components/WorkspaceDrawer';
import {
  MarketplaceProvider,
  useMarketplace,
} from './context/MarketplaceContext';
import { useTheme } from './hooks/useTheme';
import {
  CATEGORIES,
  HERO_IMAGE_PATH,
  Listing,
  SLOVAK_CITIES,
} from './types/marketplace';

type SortOrder = 'newest' | 'price-asc' | 'price-desc';

function MarketplaceContent() {
  const {
    user,
    listings,
    listingsLoading,
    isUsingShowcaseFallback,
    favoriteIds,
    orders,
    chats,
    toggleFavorite,
    signInWithGoogle,
  } = useMarketplace();

  const { mode: themeMode, setMode: setThemeMode } = useTheme();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCity, setSelectedCity] = useState<string>('Semua Kota');
  const [selectedCategory, setSelectedCategory] = useState<string>('Semua');
  const [sortOrder, setSortOrder] = useState<SortOrder>('newest');

  const [selectedListing, setSelectedListing] = useState<Listing | null>(null);
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [editingListing, setEditingListing] = useState<Listing | null>(null);

  const [workspaceOpen, setWorkspaceOpen] = useState(false);
  const [workspaceTab, setWorkspaceTab] = useState<WorkspaceTab>('orders');
  const [selectedChatId, setSelectedChatId] = useState<string | null>(null);

  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((current) => (current === msg ? null : current));
    }, 4500);
  };

  const openWorkspace = (tab: WorkspaceTab) => {
    setWorkspaceTab(tab);
    setWorkspaceOpen(true);
  };

  const handleCreateClick = async () => {
    if (!user) {
      const signedInUser = await signInWithGoogle();
      if (!signedInUser) return;
    }
    setEditingListing(null);
    setCreateModalOpen(true);
  };

  const handleToggleFavorite = async (listing: Listing) => {
    if (listing.isShowcase) {
      showToast('Iklan contoh tampilan. Pasang iklan asli untuk bertransaksi.');
      return;
    }
    if (!user) {
      await signInWithGoogle();
      return;
    }
    const currentlyFav = favoriteIds.has(listing.id);
    await toggleFavorite(listing.id);
    showToast(
      currentlyFav ? 'Dihapus dari daftar favorit.' : 'Disimpan ke favorit.',
    );
  };

  const filteredListings = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = listings.filter((item) => {
      if (selectedCategory === 'Favorit') {
        if (!favoriteIds.has(item.id)) return false;
      } else if (
        selectedCategory !== 'Semua' &&
        item.category !== selectedCategory
      ) {
        return false;
      }
      if (selectedCity !== 'Semua Kota' && item.city !== selectedCity) {
        return false;
      }
      if (q) {
        const hay =
          `${item.title} ${item.description} ${item.city} ${item.category}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (sortOrder === 'price-asc') {
      return [...list].sort((a, b) => a.priceEur - b.priceEur);
    }
    if (sortOrder === 'price-desc') {
      return [...list].sort((a, b) => b.priceEur - a.priceEur);
    }
    return list;
  }, [
    favoriteIds,
    listings,
    searchQuery,
    selectedCategory,
    selectedCity,
    sortOrder,
  ]);

  const resetFilters = () => {
    setSearchQuery('');
    setSelectedCity('Semua Kota');
    setSelectedCategory('Semua');
    setSortOrder('newest');
  };

  const pendingOrdersCount = orders.filter(
    (o) => o.status === 'Menunggu' || o.status === 'Diproses',
  ).length;

  const scrollToCatalog = () => {
    setWorkspaceOpen(false);
    document.getElementById('katalog')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F9FAFB] dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 transition-colors">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 h-14 md:h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Brand icon & wordmark */}
          <a
            href="#top"
            className="inline-flex items-center gap-2.5 font-display text-lg md:text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0"
          >
            <img
              src="/pwa-192x192.png"
              alt="Logo Pasar SK"
              className="w-8 h-8 rounded-lg object-cover shrink-0 shadow-xs"
            />
            <span>Pasar SK</span>
          </a>

          {/* Zone 2: 5 concise single-line text links (desktop) */}
          <nav
            aria-label="Navigasi Utama"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-300"
          >
            <a
              href="#katalog"
              className="hover:text-slate-900 dark:hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Katalog
            </a>
            <button
              type="button"
              onClick={() => openWorkspace('orders')}
              className="hover:text-slate-900 dark:hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Pesanan{pendingOrdersCount > 0 ? ` (${pendingOrdersCount})` : ''}
            </button>
            <button
              type="button"
              onClick={() => openWorkspace('chats')}
              className="hover:text-slate-900 dark:hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Pesan{chats.length > 0 ? ` (${chats.length})` : ''}
            </button>
            <button
              type="button"
              onClick={() => openWorkspace('my-listings')}
              className="hover:text-slate-900 dark:hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Iklan Saya
            </button>
            <button
              type="button"
              onClick={() => openWorkspace('account')}
              className="hover:text-slate-900 dark:hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              {user ? 'Akun' : 'Masuk'}
            </button>
          </nav>

          {/* Zone 3: 1 primary CTA action */}
          <div className="flex items-center gap-3 shrink-0">
            <motion.button
              type="button"
              whileTap={{ scale: 0.96 }}
              onClick={handleCreateClick}
              className="px-3.5 md:px-4 py-2 text-xs md:text-sm font-medium text-white bg-[#1D4ED8] rounded-xl hover:bg-[#1E40AF] transition-colors whitespace-nowrap shrink-0 shadow-xs focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900"
            >
              Pasang Iklan
            </motion.button>
          </div>
        </div>
      </header>

      <main id="top" className="flex-1">
        {/* Section 1: Storefront Hero (Simplified on mobile, rich split on desktop) */}
        <section className="border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-5 md:py-12 lg:py-14">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-10 items-stretch">
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                className="lg:col-span-6 flex flex-col justify-center space-y-3 md:space-y-5"
              >
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400 tracking-wide">
                  Komunitas PMI di Slovakia · Transaksi Euro (€)
                </p>
                <h1 className="font-display text-2xl sm:text-3xl md:text-[clamp(2.1rem,3.6vw,3.15rem)] font-bold text-slate-900 dark:text-slate-50 leading-[1.14] tracking-tight text-balance">
                  Jual Beli Barang Sesama PMI di Slovakia
                </h1>
                <p className="hidden sm:block text-base text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl">
                  Temukan kebutuhan musim dingin, elektronik colokan EU, sepeda
                  komuter, perabot asrama, hingga bumbu dapur Nusantara dari sesama
                  pekerja Indonesia di seluruh Slovakia.
                </p>
                <div className="hidden md:flex pt-1 flex-wrap items-center gap-5">
                  <motion.a
                    whileTap={{ scale: 0.97 }}
                    href="#katalog"
                    className="px-5 py-3 text-sm font-medium text-white dark:text-slate-900 bg-slate-900 dark:bg-slate-100 rounded-xl hover:bg-slate-800 dark:hover:bg-white transition-colors whitespace-nowrap shrink-0"
                  >
                    Jelajahi Katalog
                  </motion.a>
                  <a
                    href="#panduan"
                    className="text-sm font-medium text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white underline underline-offset-4 whitespace-nowrap shrink-0"
                  >
                    Panduan COD & Packeta
                  </a>
                </div>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, scale: 0.985 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.4, delay: 0.06, ease: [0.16, 1, 0.3, 1] }}
                className="lg:col-span-6 h-44 sm:h-60 lg:h-auto lg:min-h-[360px] rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-800 group relative"
              >
                <img
                  src={HERO_IMAGE_PATH}
                  alt="Barang kebutuhan harian PMI di apartemen Bratislava siap kirim dan COD"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.03]"
                />
                <div
                  aria-hidden="true"
                  className="md:hidden pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/55 to-transparent"
                />
                <a
                  href="#panduan"
                  className="md:hidden absolute bottom-3 left-3 text-xs font-medium text-white underline underline-offset-4"
                >
                  Panduan COD & Packeta
                </a>
              </motion.div>
            </div>

            {/* 4-Column Regional & Trust Strip (Desktop focus so mobile gets to catalog faster) */}
            <div className="hidden md:grid mt-10 pt-8 border-t border-slate-200 dark:border-slate-800 grid-cols-2 lg:grid-cols-4 gap-6">
              <div>
                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Seluruh Wilayah Slovakia
                </p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Bratislava, Trnava, Nitra, Žilina, Košice
                </p>
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Mata Uang Euro (€)
                </p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Harga jelas dan opsi nego langsung
                </p>
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  COD atau Packeta Z-BOX
                </p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Ketemuan di stasiun atau kirim antar kota
                </p>
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Chat & Pesanan Langsung
                </p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Terhubung aman dengan akun Google terverifikasi
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Section 2: Featured Marketplace Catalog */}
        <section
          id="katalog"
          className="max-w-[1200px] mx-auto px-4 sm:px-6 py-6 md:py-12"
        >
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-5 md:mb-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-xl sm:text-3xl font-bold text-slate-900 dark:text-slate-50 tracking-tight">
                  Katalog Komunitas
                </h2>
                <p className="mt-0.5 text-xs sm:text-sm text-slate-600 dark:text-slate-300">
                  {isUsingShowcaseFallback
                    ? 'Contoh katalog awal. Pasang iklan pertama Anda untuk mulai transaksi.'
                    : `${filteredListings.length} barang tersedia di Slovakia.`}
                </p>
              </div>

              {/* Compact Mobile Utility Actions */}
              <div className="flex md:hidden items-center gap-1.5 shrink-0">
                <ThemeSwitch
                  mode={themeMode}
                  onChange={setThemeMode}
                  variant="compact"
                />
                <PWAInstallButton variant="compact" />
              </div>
            </div>

            <div className="grid grid-cols-2 md:flex items-center gap-2 sm:gap-3">
              <div className="hidden md:block">
                <ThemeSwitch mode={themeMode} onChange={setThemeMode} />
              </div>

              <select
                aria-label="Filter kota di Slovakia"
                value={selectedCity}
                onChange={(e) => setSelectedCity(e.target.value)}
                className="min-h-[42px] px-3 py-2 text-xs sm:text-sm bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
              >
                <option value="Semua Kota">Semua Kota</option>
                {SLOVAK_CITIES.map((city) => (
                  <option key={city} value={city}>
                    {city}
                  </option>
                ))}
              </select>

              <select
                aria-label="Urutkan barang"
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value as SortOrder)}
                className="min-h-[42px] px-3 py-2 text-xs sm:text-sm bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
              >
                <option value="newest">Terbaru</option>
                <option value="price-asc">Termurah</option>
                <option value="price-desc">Termahal</option>
              </select>
            </div>
          </div>

          {/* Search & Animated Category Filter Toolbar */}
          <div className="space-y-3 sm:space-y-4 mb-6 sm:mb-8">
            <div className="relative max-w-xl">
              <Search className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari barang (jaket, rice cooker, sepeda, bumbu)..."
                aria-label="Cari barang"
                className="w-full min-h-[44px] pl-10 pr-10 py-2.5 text-sm bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/30 focus:border-[#1D4ED8] transition-shadow"
              />
              <AnimatePresence>
                {searchQuery && (
                  <motion.button
                    type="button"
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.8 }}
                    onClick={() => setSearchQuery('')}
                    aria-label="Hapus pencarian"
                    className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                  >
                    <X className="w-4 h-4" />
                  </motion.button>
                )}
              </AnimatePresence>
            </div>

            <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800 rounded-xl overflow-x-auto no-scrollbar">
              {[
                { id: 'Semua', label: 'Semua' },
                ...CATEGORIES.map((cat) => ({ id: cat, label: cat })),
                ...(user
                  ? [{ id: 'Favorit', label: `Favorit (${favoriteIds.size})` }]
                  : []),
              ].map((tab) => {
                const isActive = selectedCategory === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setSelectedCategory(tab.id)}
                    className={`relative min-h-[38px] px-3.5 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                      isActive
                        ? tab.id === 'Favorit'
                          ? 'text-[#1D4ED8] dark:text-blue-400'
                          : 'text-slate-900 dark:text-slate-100'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                    }`}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="active-category-pill"
                        transition={{ type: 'spring', stiffness: 450, damping: 34 }}
                        className="absolute inset-0 bg-white dark:bg-slate-800 rounded-lg shadow-xs"
                      />
                    )}
                    <span className="relative z-10">{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {listingsLoading ? (
            <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-6">
              {[1, 2, 3, 4].map((idx) => (
                <div
                  key={idx}
                  className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden animate-pulse"
                >
                  <div className="aspect-[4/3] bg-slate-200 dark:bg-slate-800" />
                  <div className="p-3 sm:p-4 space-y-2.5">
                    <div className="h-3 w-1/2 bg-slate-200 dark:bg-slate-800 rounded" />
                    <div className="h-4 w-3/4 bg-slate-200 dark:bg-slate-800 rounded" />
                    <div className="h-4 w-1/3 bg-slate-200 dark:bg-slate-800 rounded" />
                  </div>
                </div>
              ))}
            </div>
          ) : filteredListings.length === 0 ? (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 sm:p-10 text-center space-y-3"
            >
              <p className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Tidak ada barang yang cocok dengan filter Anda
              </p>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Coba ubah kata kunci pencarian, kota Slovakia, atau kategori barang.
              </p>
              <motion.button
                type="button"
                whileTap={{ scale: 0.96 }}
                onClick={resetFilters}
                className="min-h-[42px] px-4 py-2 text-sm font-medium text-white dark:text-slate-900 bg-slate-900 dark:bg-slate-100 rounded-xl hover:bg-slate-800 dark:hover:bg-white transition-colors"
              >
                Reset Filter
              </motion.button>
            </motion.div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-6">
              {filteredListings.map((item, idx) => (
                <ListingCard
                  key={item.id}
                  listing={item}
                  index={idx}
                  isFavorite={favoriteIds.has(item.id)}
                  onSelect={(clicked) => setSelectedListing(clicked)}
                  onToggleFavorite={handleToggleFavorite}
                />
              ))}
            </div>
          )}
        </section>

        {/* Section 3: How Safe P2P Trade Works in Slovakia */}
        <section
          id="panduan"
          className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900"
        >
          <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-10 md:py-16">
            <div className="max-w-2xl mb-6 md:mb-10">
              <h2 className="font-display text-xl sm:text-3xl font-bold text-slate-900 dark:text-slate-50 tracking-tight">
                Cara Transaksi Aman di Slovakia
              </h2>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                Dirancang khusus untuk kebutuhan pekerja migran Indonesia: mudah
                untuk pindahan mes, titip kirim antar kota, maupun jual cepat
                sebelum pulang ke tanah air.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-8 pt-6 border-t border-slate-200 dark:border-slate-800">
              <div className="space-y-1.5">
                <h3 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100">
                  01. Pilih Kota & Cek Kondisi
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  Filter barang di sekitar kota kerja Anda seperti Bratislava,
                  Trnava, Nitra, atau Košice. Gunakan fitur Chat Penjual untuk
                  menanyakan detail colokan listrik EU atau ukuran barang.
                </p>
              </div>
              <div className="space-y-1.5">
                <h3 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100">
                  02. COD Stasiun atau Packeta
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  Untuk satu kota, sepakati ketemuan (COD) di stasiun kereta,
                  halte, atau pusat belanja. Untuk antar kota, kirim lewat loker
                  Packeta (Z-BOX) atau Slovenská pošta dengan kode pos (PSČ).
                </p>
              </div>
              <div className="space-y-1.5">
                <h3 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100">
                  03. Bayar Euro & Konfirmasi
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  Semua harga tercantum dalam Euro (€). Pembeli dan penjual
                  dapat memantau status pesanan dari Menunggu hingga Selesai
                  langsung di panel Pesanan.
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer (adds bottom clearance on mobile for the fixed bottom tab bar) */}
      <footer className="border-t border-slate-200 dark:border-slate-800 bg-[#F9FAFB] dark:bg-slate-950 pb-20 md:pb-0">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-7 md:py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
          <p>
            Pasar SK · Ruang Jual Beli Komunitas Pekerja Migran Indonesia di
            Slovakia.
          </p>
          <div className="hidden md:flex flex-wrap items-center gap-5">
            <a href="#katalog" className="hover:text-slate-900 dark:hover:text-white">
              Katalog
            </a>
            <button
              type="button"
              onClick={handleCreateClick}
              className="hover:text-slate-900 dark:hover:text-white"
            >
              Pasang Iklan
            </button>
            <button
              type="button"
              onClick={() => openWorkspace('orders')}
              className="hover:text-slate-900 dark:hover:text-white"
            >
              Pesanan
            </button>
            <button
              type="button"
              onClick={() => openWorkspace('chats')}
              className="hover:text-slate-900 dark:hover:text-white"
            >
              Pesan
            </button>
          </div>
        </div>
      </footer>

      {/* Fixed Thumb-Zone Bottom Tab Bar (Mobile Only) */}
      <nav
        aria-label="Navigasi Cepat HP"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 pb-safe"
      >
        <div className="grid grid-cols-4 h-14 items-center">
          <button
            type="button"
            onClick={scrollToCatalog}
            className={`h-full flex flex-col items-center justify-center gap-0.5 transition-colors active:scale-95 ${
              !workspaceOpen
                ? 'text-[#1D4ED8] dark:text-blue-400'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            <Store className="w-5 h-5" strokeWidth={!workspaceOpen ? 2.2 : 1.8} />
            <span className="text-[10px] font-medium tracking-tight whitespace-nowrap">
              Katalog
            </span>
          </button>

          <button
            type="button"
            onClick={() => openWorkspace('orders')}
            className={`h-full flex flex-col items-center justify-center gap-0.5 transition-colors active:scale-95 ${
              workspaceOpen && workspaceTab === 'orders'
                ? 'text-[#1D4ED8] dark:text-blue-400'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            <ShoppingBag
              className="w-5 h-5"
              strokeWidth={workspaceOpen && workspaceTab === 'orders' ? 2.2 : 1.8}
            />
            <span className="text-[10px] font-medium tracking-tight whitespace-nowrap">
              Pesanan{pendingOrdersCount > 0 ? ` (${pendingOrdersCount})` : ''}
            </span>
          </button>

          <button
            type="button"
            onClick={() => openWorkspace('chats')}
            className={`h-full flex flex-col items-center justify-center gap-0.5 transition-colors active:scale-95 ${
              workspaceOpen && workspaceTab === 'chats'
                ? 'text-[#1D4ED8] dark:text-blue-400'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            <MessageSquare
              className="w-5 h-5"
              strokeWidth={workspaceOpen && workspaceTab === 'chats' ? 2.2 : 1.8}
            />
            <span className="text-[10px] font-medium tracking-tight whitespace-nowrap">
              Pesan{chats.length > 0 ? ` (${chats.length})` : ''}
            </span>
          </button>

          <button
            type="button"
            onClick={() => openWorkspace('account')}
            className={`h-full flex flex-col items-center justify-center gap-0.5 transition-colors active:scale-95 ${
              workspaceOpen &&
              (workspaceTab === 'account' || workspaceTab === 'my-listings')
                ? 'text-[#1D4ED8] dark:text-blue-400'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            <User
              className="w-5 h-5"
              strokeWidth={
                workspaceOpen &&
                (workspaceTab === 'account' || workspaceTab === 'my-listings')
                  ? 2.2
                  : 1.8
              }
            />
            <span className="text-[10px] font-medium tracking-tight whitespace-nowrap">
              {user ? 'Akun' : 'Masuk'}
            </span>
          </button>
        </div>
      </nav>

      {/* Drawers & Modals */}
      <ListingDetailDrawer
        listing={selectedListing}
        onClose={() => setSelectedListing(null)}
        onOpenChat={(chatId) => {
          setSelectedChatId(chatId);
          openWorkspace('chats');
        }}
        onEditListing={(listing) => {
          setEditingListing(listing);
          setCreateModalOpen(true);
        }}
        onRequireAuth={() => openWorkspace('account')}
        onNotify={showToast}
      />

      <CreateListingModal
        isOpen={createModalOpen}
        editingListing={editingListing}
        onClose={() => {
          setCreateModalOpen(false);
          setEditingListing(null);
        }}
        onSuccess={showToast}
      />

      <WorkspaceDrawer
        isOpen={workspaceOpen}
        activeTab={workspaceTab}
        selectedChatId={selectedChatId}
        themeMode={themeMode}
        onChangeTheme={setThemeMode}
        onSelectTab={setWorkspaceTab}
        onSelectChatId={setSelectedChatId}
        onClose={() => setWorkspaceOpen(false)}
        onOpenListing={(listing) => setSelectedListing(listing)}
        onEditListing={(listing) => {
          setEditingListing(listing);
          setCreateModalOpen(true);
        }}
        onCreateNewListing={handleCreateClick}
        onNotify={showToast}
      />

      {/* Animated Non-blocking Toast */}
      <AnimatePresence>
        {toast && (
          <motion.div
            key="toast-banner"
            role="status"
            initial={{ opacity: 0, y: 18, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 420, damping: 30 }}
            className="fixed bottom-16 md:bottom-5 left-4 right-4 sm:left-auto sm:right-5 z-50 sm:max-w-sm bg-slate-900 dark:bg-slate-800 text-white border border-slate-800 dark:border-slate-700 px-4 py-3 rounded-xl shadow-xl flex items-center justify-between gap-3 text-sm"
          >
            <span>{toast}</span>
            <button
              type="button"
              onClick={() => setToast(null)}
              aria-label="Tutup notifikasi"
              className="text-slate-300 hover:text-white shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <OfflineIndicator />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <MotionConfig reducedMotion="user">
        <MarketplaceProvider>
          <MarketplaceContent />
        </MarketplaceProvider>
      </MotionConfig>
    </ErrorBoundary>
  );
}
