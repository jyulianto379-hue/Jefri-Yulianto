import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Timestamp,
  collection,
  onSnapshot,
  orderBy,
  query,
  where,
} from 'firebase/firestore';
import { ArrowLeft, LogOut, Send, X } from 'lucide-react';
import { useMarketplace } from '../context/MarketplaceContext';
import { OperationType, db, handleFirestoreError } from '../lib/firebase';
import {
  FIELD_LIMITS,
  formatEuro,
  formatRelativeDate,
} from '../lib/validation';
import {
  ChatMessage,
  Listing,
  OrderStatus,
  SLOVAK_CITIES,
  SlovakCity,
} from '../types/marketplace';
import { ThemeMode } from '../hooks/useTheme';
import { PWAInstallButton } from './PWAInstallButton';
import { ThemeSwitch } from './ThemeSwitch';

export type WorkspaceTab = 'orders' | 'chats' | 'my-listings' | 'account';

interface WorkspaceDrawerProps {
  isOpen: boolean;
  activeTab: WorkspaceTab;
  selectedChatId: string | null;
  themeMode: ThemeMode;
  onChangeTheme: (mode: ThemeMode) => void;
  onSelectTab: (tab: WorkspaceTab) => void;
  onSelectChatId: (chatId: string | null) => void;
  onClose: () => void;
  onOpenListing: (listing: Listing) => void;
  onEditListing: (listing: Listing) => void;
  onCreateNewListing: () => void;
  onNotify: (msg: string) => void;
}

export function WorkspaceDrawer({
  isOpen,
  activeTab,
  selectedChatId,
  themeMode,
  onChangeTheme,
  onSelectTab,
  onSelectChatId,
  onClose,
  onOpenListing,
  onEditListing,
  onCreateNewListing,
  onNotify,
}: WorkspaceDrawerProps) {
  const {
    user,
    publicProfile,
    privateInfo,
    myListings,
    orders,
    chats,
    signInWithGoogle,
    logout,
    updateProfileSettings,
    updateOrderStatus,
    sendMessage,
    authError,
  } = useMarketplace();

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [messageInput, setMessageInput] = useState('');
  const [sendingMsg, setSendingMsg] = useState(false);
  const [mobileShowThread, setMobileShowThread] = useState(false);

  const [displayName, setDisplayName] = useState('');
  const [city, setCity] = useState<SlovakCity>('Bratislava');
  const [whatsapp, setWhatsapp] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [defaultPickupNote, setDefaultPickupNote] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  useEffect(() => {
    if (!publicProfile && !privateInfo) return;
    setDisplayName(publicProfile?.displayName || user?.displayName || '');
    setCity(publicProfile?.city || 'Bratislava');
    setWhatsapp(privateInfo?.whatsapp || '');
    setPostalCode(privateInfo?.postalCode || '');
    setDefaultPickupNote(privateInfo?.defaultPickupNote || '');
  }, [publicProfile, privateInfo, user]);

  useEffect(() => {
    if (selectedChatId) {
      setMobileShowThread(true);
    }
  }, [selectedChatId]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const activeChat =
    chats.find((c) => c.id === selectedChatId) || chats[0] || null;

  useEffect(() => {
    if (!isOpen || activeTab !== 'chats' || !user || !activeChat) {
      setMessages([]);
      return;
    }

    const q = query(
      collection(db, 'chats', activeChat.id, 'messages'),
      where(
        activeChat.buyerId === user.uid ? 'buyerId' : 'sellerId',
        '==',
        user.uid,
      ),
      orderBy('createdAt', 'asc'),
    );

    const unsub = onSnapshot(
      q,
      (snap) => {
        setMessages(
          snap.docs.map((docSnap) => {
            const d = docSnap.data();
            return {
              id: docSnap.id,
              chatId: String(d.chatId),
              senderId: String(d.senderId),
              senderName: String(d.senderName),
              buyerId: String(d.buyerId),
              sellerId: String(d.sellerId),
              text: String(d.text),
              createdAt:
                d.createdAt instanceof Timestamp ? d.createdAt.toDate() : null,
            };
          }),
        );
      },
      (err) =>
        handleFirestoreError(
          err,
          OperationType.LIST,
          `chats/${activeChat.id}/messages`,
        ),
    );

    return () => unsub();
  }, [activeChat, activeTab, isOpen, user]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeChat || !messageInput.trim()) return;
    setSendingMsg(true);
    try {
      await sendMessage(activeChat, messageInput);
      setMessageInput('');
    } finally {
      setSendingMsg(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!displayName.trim()) return;
    setSavingProfile(true);
    try {
      await updateProfileSettings({
        displayName,
        city,
        whatsapp,
        postalCode,
        defaultPickupNote,
      });
      onNotify('Profil dan alamat Slovakia berhasil disimpan.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleOrderAction = async (orderId: string, nextStatus: OrderStatus) => {
    await updateOrderStatus(orderId, nextStatus);
    onNotify(`Status pesanan diperbarui ke ${nextStatus}.`);
  };

  const tabs: { id: WorkspaceTab; label: string; count?: number }[] = [
    { id: 'orders', label: 'Pesanan', count: orders.length },
    { id: 'chats', label: 'Pesan', count: chats.length },
    { id: 'my-listings', label: 'Iklan Saya', count: myListings.length },
    { id: 'account', label: user ? 'Akun' : 'Masuk' },
  ];

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="workspace-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={onClose}
          className="fixed inset-0 z-50 bg-slate-900/50 dark:bg-black/75 backdrop-blur-sm flex items-end md:items-stretch justify-end"
          role="dialog"
          aria-modal="true"
          aria-label="Ruang Transaksi Pengguna"
        >
          <motion.div
            initial={{ y: 40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 32, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 360, damping: 32 }}
            onClick={(e) => e.stopPropagation()}
            className="bg-white dark:bg-slate-900 w-full md:max-w-2xl h-[92dvh] md:h-full rounded-t-3xl md:rounded-none md:border-l border-t md:border-t-0 border-slate-200 dark:border-slate-800 flex flex-col overflow-hidden shadow-2xl"
          >
            {/* Mobile Drag Handle */}
            <div className="md:hidden pt-2.5 pb-1 flex justify-center shrink-0">
              <span className="w-10 h-1.5 rounded-full bg-slate-300 dark:bg-slate-700" />
            </div>

            <div className="px-5 sm:px-6 py-3 sm:py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4 shrink-0">
              <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                Aktivitas & Akun
              </h2>
              <motion.button
                type="button"
                whileTap={{ scale: 0.9 }}
                onClick={onClose}
                aria-label="Tutup panel"
                className="w-11 h-11 rounded-xl text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center transition-colors"
              >
                <X className="w-5 h-5" />
              </motion.button>
            </div>

            <div className="px-4 sm:px-6 py-2.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 flex items-center gap-1 overflow-x-auto no-scrollbar shrink-0">
              {tabs.map((tab) => {
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      onSelectTab(tab.id);
                      setMobileShowThread(false);
                    }}
                    className={`relative min-h-[38px] px-3.5 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                      isActive
                        ? 'text-slate-900 dark:text-slate-100'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="workspace-active-tab"
                        transition={{ type: 'spring', stiffness: 450, damping: 34 }}
                        className="absolute inset-0 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg shadow-xs"
                      />
                    )}
                    <span className="relative z-10">
                      {tab.label}
                      {typeof tab.count === 'number' && tab.count > 0 && (
                        <span className="ml-1.5 font-mono tabular-nums text-slate-500 dark:text-slate-400">
                          ({tab.count})
                        </span>
                      )}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex-1 overflow-y-auto p-4 sm:p-6 pb-safe">
              {!user ? (
                <div className="max-w-md mx-auto py-8 sm:py-12 text-center space-y-5">
                  <h3 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
                    Masuk ke Akun Pasar SK
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    Gunakan akun Google Anda untuk memasang iklan barang, mengirim
                    pesan ke sesama PMI di Slovakia, dan memantau pesanan COD atau
                    Packeta.
                  </p>
                  {authError && (
                    <p className="text-xs text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-900 rounded-xl p-3">
                      {authError}
                    </p>
                  )}
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.97 }}
                    onClick={signInWithGoogle}
                    className="w-full min-h-[48px] px-5 py-3 bg-[#1D4ED8] text-white text-sm font-medium rounded-xl hover:bg-[#1E40AF] transition-colors whitespace-nowrap"
                  >
                    Masuk dengan Google
                  </motion.button>
                  <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-col items-center gap-2">
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                      Mode Tampilan
                    </span>
                    <ThemeSwitch mode={themeMode} onChange={onChangeTheme} />
                  </div>
                </div>
              ) : activeTab === 'orders' ? (
                <div className="space-y-4">
                  {orders.length === 0 ? (
                    <div className="py-12 text-center text-sm text-slate-500 dark:text-slate-400">
                      Belum ada pesanan masuk maupun keluar.
                    </div>
                  ) : (
                    orders.map((order) => {
                      const isSeller = order.sellerId === user.uid;
                      return (
                        <div
                          key={order.id}
                          className="border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-3 bg-white dark:bg-slate-950/60"
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <p className="text-xs text-slate-500 dark:text-slate-400">
                                {isSeller ? 'Pesanan Masuk' : 'Pesanan Saya'}
                                <span aria-hidden="true"> · </span>
                                <span>{order.deliveryMethod}</span>
                                <span aria-hidden="true"> · </span>
                                <span>{formatRelativeDate(order.createdAt)}</span>
                              </p>
                              <h4 className="mt-1 text-sm font-semibold text-slate-900 dark:text-slate-100">
                                {order.listingTitle}
                              </h4>
                            </div>
                            <span className="font-mono tabular-nums text-sm font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap">
                              {formatEuro(order.priceEur)}
                            </span>
                          </div>

                          <div className="text-xs text-slate-600 dark:text-slate-300 space-y-1 pt-2 border-t border-slate-100 dark:border-slate-800">
                            <p>
                              {isSeller ? 'Pembeli' : 'Penjual'}:{' '}
                              <span className="font-medium text-slate-800 dark:text-slate-100">
                                {isSeller ? order.buyerName : order.sellerName}
                              </span>
                              {isSeller && (
                                <>
                                  <span aria-hidden="true"> · </span>
                                  <span className="font-mono">{order.buyerPhone}</span>
                                </>
                              )}
                            </p>
                            <p>
                              Tujuan: {order.city} ({order.postalCode})
                              {order.note ? ` — ${order.note}` : ''}
                            </p>
                          </div>

                          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                            <span
                              className={`text-xs font-medium ${
                                order.status === 'Selesai'
                                  ? 'text-emerald-700 dark:text-emerald-400'
                                  : order.status === 'Dibatalkan'
                                    ? 'text-red-700 dark:text-red-400'
                                    : order.status === 'Diproses'
                                      ? 'text-[#1D4ED8] dark:text-blue-400'
                                      : 'text-amber-700 dark:text-amber-400'
                              }`}
                            >
                              Status: {order.status}
                            </span>

                            <div className="flex items-center gap-2">
                              {!isSeller && order.status === 'Menunggu' && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleOrderAction(order.id, 'Dibatalkan')
                                  }
                                  className="min-h-[38px] px-3 py-1.5 text-xs font-medium text-red-700 dark:text-red-400 border border-red-200 dark:border-red-900 rounded-lg hover:bg-red-50 dark:hover:bg-red-950/50 transition-colors whitespace-nowrap"
                                >
                                  Batalkan
                                </button>
                              )}
                              {isSeller && order.status === 'Menunggu' && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleOrderAction(order.id, 'Diproses')
                                    }
                                    className="min-h-[38px] px-3 py-1.5 text-xs font-medium text-white bg-[#1D4ED8] rounded-lg hover:bg-[#1E40AF] transition-colors whitespace-nowrap"
                                  >
                                    Proses Pesanan
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleOrderAction(order.id, 'Dibatalkan')
                                    }
                                    className="min-h-[38px] px-3 py-1.5 text-xs font-medium text-red-700 dark:text-red-400 border border-red-200 dark:border-red-900 rounded-lg hover:bg-red-50 dark:hover:bg-red-950/50 transition-colors whitespace-nowrap"
                                  >
                                    Tolak
                                  </button>
                                </>
                              )}
                              {isSeller && order.status === 'Diproses' && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleOrderAction(order.id, 'Selesai')
                                  }
                                  className="min-h-[38px] px-3 py-1.5 text-xs font-medium text-white bg-emerald-700 rounded-lg hover:bg-emerald-800 transition-colors whitespace-nowrap"
                                >
                                  Tandai Selesai
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              ) : activeTab === 'chats' ? (
                <div className="h-full flex flex-col gap-4">
                  {chats.length === 0 ? (
                    <div className="py-12 text-center text-sm text-slate-500 dark:text-slate-400">
                      Belum ada percakapan. Klik “Chat Penjual” pada barang yang Anda
                      minati.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-5 gap-4 h-full min-h-[420px]">
                      <div
                        className={`${
                          mobileShowThread ? 'hidden md:block' : 'block'
                        } md:col-span-2 border border-slate-200 dark:border-slate-800 rounded-2xl divide-y divide-slate-100 dark:divide-slate-800 overflow-y-auto max-h-[540px]`}
                      >
                        {chats.map((chat) => {
                          const peerName =
                            chat.buyerId === user.uid
                              ? chat.sellerName
                              : chat.buyerName;
                          const isSelected = activeChat?.id === chat.id;
                          return (
                            <button
                              key={chat.id}
                              type="button"
                              onClick={() => {
                                onSelectChatId(chat.id);
                                setMobileShowThread(true);
                              }}
                              className={`w-full min-h-[60px] p-3.5 text-left transition-colors ${
                                isSelected
                                  ? 'bg-slate-100 dark:bg-slate-800'
                                  : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                              }`}
                            >
                              <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                                {peerName}
                              </p>
                              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                                {chat.listingTitle} · {formatEuro(chat.listingPriceEur)}
                              </p>
                              <p className="text-xs text-slate-600 dark:text-slate-300 truncate mt-1">
                                {chat.lastMessage}
                              </p>
                            </button>
                          );
                        })}
                      </div>

                      <div
                        className={`${
                          mobileShowThread ? 'flex' : 'hidden md:flex'
                        } md:col-span-3 border border-slate-200 dark:border-slate-800 rounded-2xl flex-col overflow-hidden bg-slate-50/50 dark:bg-slate-950/60`}
                      >
                        {activeChat ? (
                          <>
                            <div className="px-4 py-3 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex items-center gap-3">
                              <button
                                type="button"
                                onClick={() => setMobileShowThread(false)}
                                aria-label="Kembali ke daftar pesan"
                                className="md:hidden w-9 h-9 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center shrink-0"
                              >
                                <ArrowLeft className="w-4 h-4" />
                              </button>
                              <div className="min-w-0">
                                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                                  {activeChat.listingTitle}
                                </p>
                                <p className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums truncate">
                                  {formatEuro(activeChat.listingPriceEur)} ·{' '}
                                  {activeChat.buyerId === user.uid
                                    ? activeChat.sellerName
                                    : activeChat.buyerName}
                                </p>
                              </div>
                            </div>

                            <div className="flex-1 p-4 space-y-2.5 overflow-y-auto max-h-[380px]">
                              {messages.length === 0 ? (
                                <p className="text-xs text-slate-400 dark:text-slate-500 text-center py-6">
                                  Kirim pesan pertama untuk menanyakan kondisi atau
                                  lokasi COD.
                                </p>
                              ) : (
                                messages.map((m) => {
                                  const mine = m.senderId === user.uid;
                                  return (
                                    <div
                                      key={m.id}
                                      className={`flex ${mine ? 'justify-end' : 'justify-start'}`}
                                    >
                                      <div
                                        className={`max-w-[82%] px-3.5 py-2 rounded-2xl text-sm ${
                                          mine
                                            ? 'bg-[#1D4ED8] text-white'
                                            : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100'
                                        }`}
                                      >
                                        <p className="leading-snug">{m.text}</p>
                                      </div>
                                    </div>
                                  );
                                })
                              )}
                            </div>

                            <form
                              onSubmit={handleSendMessage}
                              className="p-3 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 flex items-center gap-2"
                            >
                              <input
                                type="text"
                                maxLength={FIELD_LIMITS.chatText.max}
                                value={messageInput}
                                onChange={(e) => setMessageInput(e.target.value)}
                                placeholder="Tulis pesan..."
                                className="flex-1 px-3 py-2.5 text-sm bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                              />
                              <motion.button
                                type="submit"
                                whileTap={{ scale: 0.92 }}
                                disabled={sendingMsg || !messageInput.trim()}
                                aria-label="Kirim pesan"
                                className="w-11 h-11 bg-[#1D4ED8] text-white rounded-xl hover:bg-[#1E40AF] disabled:opacity-50 flex items-center justify-center transition-colors shrink-0"
                              >
                                <Send className="w-4 h-4" />
                              </motion.button>
                            </form>
                          </>
                        ) : null}
                      </div>
                    </div>
                  )}
                </div>
              ) : activeTab === 'my-listings' ? (
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-4">
                    <p className="text-sm text-slate-600 dark:text-slate-300">
                      Kelola barang yang Anda jual di Slovakia.
                    </p>
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.96 }}
                      onClick={() => {
                        onClose();
                        onCreateNewListing();
                      }}
                      className="min-h-[40px] px-4 py-2 text-xs font-medium text-white bg-[#1D4ED8] rounded-xl hover:bg-[#1E40AF] transition-colors whitespace-nowrap"
                    >
                      Pasang Iklan Baru
                    </motion.button>
                  </div>

                  {myListings.length === 0 ? (
                    <div className="py-12 text-center text-sm text-slate-500 dark:text-slate-400">
                      Anda belum memiliki iklan aktif.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {myListings.map((item) => (
                        <div
                          key={item.id}
                          className="border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950/60 rounded-2xl p-4 flex items-center justify-between gap-4"
                        >
                          <div className="min-w-0">
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                              {item.category} · {item.city} · {item.status}
                            </p>
                            <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate mt-0.5">
                              {item.title}
                            </h4>
                            <p className="font-mono tabular-nums text-xs font-medium text-slate-700 dark:text-slate-300 mt-1">
                              {formatEuro(item.priceEur)}
                            </p>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                onClose();
                                onOpenListing(item);
                              }}
                              className="min-h-[38px] px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
                            >
                              Detail
                            </button>
                            {item.status !== 'Terjual' && (
                              <button
                                type="button"
                                onClick={() => {
                                  onClose();
                                  onEditListing(item);
                                }}
                                className="min-h-[38px] px-3 py-1.5 text-xs font-medium text-[#1D4ED8] dark:text-blue-400 border border-blue-200 dark:border-blue-900 rounded-lg hover:bg-blue-50 dark:hover:bg-blue-950/50 whitespace-nowrap"
                              >
                                Edit
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <form onSubmit={handleSaveProfile} className="space-y-4 max-w-lg">
                  <div className="pb-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {publicProfile?.displayName || user.displayName}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        {user.email}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={logout}
                      className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      Keluar
                    </button>
                  </div>

                  <div className="pb-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-xs font-medium text-slate-700 dark:text-slate-200">
                        Mode Tampilan
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        Otomatis mengikuti pengaturan siang/malam perangkat Anda
                      </p>
                    </div>
                    <ThemeSwitch mode={themeMode} onChange={onChangeTheme} />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                      Nama Tampilan
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={FIELD_LIMITS.displayName.max}
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                        Kota Domisili di Slovakia
                      </label>
                      <select
                        value={city}
                        onChange={(e) => setCity(e.target.value as SlovakCity)}
                        className="w-full px-3.5 py-2.5 text-sm border border-slate-300 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                      >
                        {SLOVAK_CITIES.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                        Kode Pos (PSČ) Default
                      </label>
                      <input
                        type="text"
                        maxLength={FIELD_LIMITS.postalCodeMax}
                        value={postalCode}
                        onChange={(e) => setPostalCode(e.target.value)}
                        placeholder="821 01"
                        className="w-full px-3.5 py-2.5 text-sm font-mono bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                      Nomor WhatsApp / Telepon Slovakia (Privat untuk Pesanan)
                    </label>
                    <input
                      type="tel"
                      maxLength={FIELD_LIMITS.whatsappMax}
                      value={whatsapp}
                      onChange={(e) => setWhatsapp(e.target.value)}
                      placeholder="+421 9xx xxx xxx"
                      className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                      Catatan Titik COD / Packeta Favorit (Privat)
                    </label>
                    <input
                      type="text"
                      maxLength={FIELD_LIMITS.pickupNoteMax}
                      value={defaultPickupNote}
                      onChange={(e) => setDefaultPickupNote(e.target.value)}
                      placeholder="Mis. Z-BOX Kaufland Ružinov / Stasiun Trnava"
                      className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <motion.button
                      type="submit"
                      whileTap={{ scale: 0.97 }}
                      disabled={savingProfile}
                      className="min-h-[44px] px-5 py-2.5 text-sm font-medium text-white bg-[#1D4ED8] rounded-xl hover:bg-[#1E40AF] disabled:opacity-60 transition-colors whitespace-nowrap"
                    >
                      {savingProfile ? 'Menyimpan...' : 'Simpan Pengaturan'}
                    </motion.button>
                    <PWAInstallButton />
                  </div>
                </form>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
