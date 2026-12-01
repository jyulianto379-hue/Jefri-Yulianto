import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  User,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import {
  Timestamp,
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  OperationType,
  auth,
  db,
  googleProvider,
  handleFirestoreError,
} from '../lib/firebase';
import {
  ChatThread,
  DeliveryMethod,
  Listing,
  ListingCategory,
  ListingCondition,
  ListingStatus,
  Order,
  OrderDeliveryMethod,
  OrderStatus,
  SHOWCASE_LISTINGS,
  SlovakCity,
  UserPrivateInfo,
  UserPublicProfile,
} from '../types/marketplace';

interface CreateListingInput {
  title: string;
  description: string;
  priceEur: number;
  negotiable: boolean;
  category: ListingCategory;
  condition: ListingCondition;
  city: SlovakCity;
  deliveryMethod: DeliveryMethod;
  imageUrl: string;
}

interface CreateOrderInput {
  listing: Listing;
  buyerName: string;
  buyerPhone: string;
  city: string;
  postalCode: string;
  deliveryMethod: OrderDeliveryMethod;
  note: string;
}

interface MarketplaceContextValue {
  user: User | null;
  authReady: boolean;
  publicProfile: UserPublicProfile | null;
  privateInfo: UserPrivateInfo | null;
  listings: Listing[];
  myListings: Listing[];
  isUsingShowcaseFallback: boolean;
  listingsLoading: boolean;
  favoriteIds: Set<string>;
  orders: Order[];
  chats: ChatThread[];
  signInWithGoogle: () => Promise<User | null>;
  logout: () => Promise<void>;
  updateProfileSettings: (data: {
    displayName: string;
    city: SlovakCity;
    whatsapp: string;
    postalCode: string;
    defaultPickupNote: string;
  }) => Promise<void>;
  createListing: (input: CreateListingInput) => Promise<string>;
  updateListing: (
    listingId: string,
    input: Partial<CreateListingInput> & { status?: ListingStatus },
  ) => Promise<void>;
  deleteListing: (listingId: string) => Promise<void>;
  toggleFavorite: (listingId: string) => Promise<void>;
  createOrder: (input: CreateOrderInput) => Promise<string>;
  updateOrderStatus: (orderId: string, status: OrderStatus) => Promise<void>;
  openOrCreateChat: (listing: Listing) => Promise<string>;
  sendMessage: (chat: ChatThread, text: string) => Promise<void>;
  authError: string | null;
  clearAuthError: () => void;
}

const MarketplaceContext = createContext<MarketplaceContextValue | null>(null);

function toDateOrNull(val: unknown): Date | null {
  if (val instanceof Timestamp) return val.toDate();
  return null;
}

function generateCleanId(prefix: string): string {
  const randomPart =
    typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 16)
      : Math.random().toString(36).slice(2, 14);
  return `${prefix}_${Date.now()}_${randomPart}`;
}

export function MarketplaceProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [publicProfile, setPublicProfile] = useState<UserPublicProfile | null>(null);
  const [privateInfo, setPrivateInfo] = useState<UserPrivateInfo | null>(null);

  const [firestoreListings, setFirestoreListings] = useState<Listing[]>([]);
  const [myListings, setMyListings] = useState<Listing[]>([]);
  const [listingsLoading, setListingsLoading] = useState(true);
  const [favoriteIds, setFavoriteIds] = useState<Set<string>>(new Set());

  const [buyerOrders, setBuyerOrders] = useState<Order[]>([]);
  const [sellerOrders, setSellerOrders] = useState<Order[]>([]);
  const [buyerChats, setBuyerChats] = useState<ChatThread[]>([]);
  const [sellerChats, setSellerChats] = useState<ChatThread[]>([]);

  // Auth listener & user profile bootstrap
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);

      if (!firebaseUser) {
        setPublicProfile(null);
        setPrivateInfo(null);
        setFavoriteIds(new Set());
        setBuyerOrders([]);
        setSellerOrders([]);
        setBuyerChats([]);
        setSellerChats([]);
        setMyListings([]);
        return;
      }

      const publicRef = doc(db, 'users', firebaseUser.uid);
      const privateRef = doc(db, 'users', firebaseUser.uid, 'private', 'contact');

      try {
        const publicSnap = await getDoc(publicRef);
        if (!publicSnap.exists()) {
          await setDoc(publicRef, {
            uid: firebaseUser.uid,
            displayName: (firebaseUser.displayName || 'Anggota PMI').slice(0, 80),
            city: 'Bratislava',
            photoURL: (firebaseUser.photoURL || '').slice(0, 500),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `users/${firebaseUser.uid}`);
      }

      try {
        const privateSnap = await getDoc(privateRef);
        if (!privateSnap.exists()) {
          await setDoc(privateRef, {
            uid: firebaseUser.uid,
            email: (firebaseUser.email || 'user@example.com').slice(0, 160),
            whatsapp: '',
            postalCode: '',
            defaultPickupNote: '',
            updatedAt: serverTimestamp(),
          });
        }
      } catch (err) {
        handleFirestoreError(
          err,
          OperationType.WRITE,
          `users/${firebaseUser.uid}/private/contact`,
        );
      }
    });

    return () => unsub();
  }, []);

  // Public published listings listener
  useEffect(() => {
    const q = query(collection(db, 'listings'), where('isPublished', '==', true));
    const unsub = onSnapshot(
      q,
      (snapshot) => {
        const items: Listing[] = snapshot.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            id: docSnap.id,
            sellerId: String(d.sellerId || ''),
            sellerName: String(d.sellerName || 'Penjual'),
            title: String(d.title || ''),
            description: String(d.description || ''),
            priceEur: Number(d.priceEur || 0),
            negotiable: Boolean(d.negotiable),
            category: d.category as ListingCategory,
            condition: d.condition as ListingCondition,
            city: d.city as SlovakCity,
            deliveryMethod: d.deliveryMethod as DeliveryMethod,
            imageUrl: String(d.imageUrl || ''),
            status: d.status as ListingStatus,
            isPublished: Boolean(d.isPublished),
            createdAt: toDateOrNull(d.createdAt),
            updatedAt: toDateOrNull(d.updatedAt),
          };
        });
        items.sort((a, b) => {
          const tA = a.createdAt ? a.createdAt.getTime() : 0;
          const tB = b.createdAt ? b.createdAt.getTime() : 0;
          return tB - tA;
        });
        setFirestoreListings(items);
        setListingsLoading(false);
      },
      (err) => {
        setListingsLoading(false);
        handleFirestoreError(err, OperationType.LIST, 'listings');
      },
    );
    return () => unsub();
  }, []);

  // Authenticated user-scoped listeners
  useEffect(() => {
    if (!authReady || !user) return;

    const uid = user.uid;
    const unsubPublic = onSnapshot(
      doc(db, 'users', uid),
      (snap) => {
        if (snap.exists()) {
          const d = snap.data();
          setPublicProfile({
            uid: String(d.uid),
            displayName: String(d.displayName || 'Anggota PMI'),
            city: (d.city || 'Bratislava') as SlovakCity,
            photoURL: d.photoURL ? String(d.photoURL) : undefined,
            createdAt: toDateOrNull(d.createdAt),
            updatedAt: toDateOrNull(d.updatedAt),
          });
        }
      },
      (err) => handleFirestoreError(err, OperationType.GET, `users/${uid}`),
    );

    const unsubPrivate = onSnapshot(
      doc(db, 'users', uid, 'private', 'contact'),
      (snap) => {
        if (snap.exists()) {
          const d = snap.data();
          setPrivateInfo({
            uid: String(d.uid),
            email: String(d.email || ''),
            whatsapp: String(d.whatsapp || ''),
            postalCode: String(d.postalCode || ''),
            defaultPickupNote: String(d.defaultPickupNote || ''),
            updatedAt: toDateOrNull(d.updatedAt),
          });
        }
      },
      (err) =>
        handleFirestoreError(err, OperationType.GET, `users/${uid}/private/contact`),
    );

    const unsubFavs = onSnapshot(
      query(collection(db, 'users', uid, 'favorites'), where('userId', '==', uid)),
      (snap) => {
        const next = new Set<string>();
        snap.docs.forEach((docSnap) => next.add(docSnap.id));
        setFavoriteIds(next);
      },
      (err) =>
        handleFirestoreError(err, OperationType.LIST, `users/${uid}/favorites`),
    );

    const unsubMyListings = onSnapshot(
      query(collection(db, 'listings'), where('sellerId', '==', uid)),
      (snap) => {
        const items: Listing[] = snap.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            id: docSnap.id,
            sellerId: String(d.sellerId || ''),
            sellerName: String(d.sellerName || ''),
            title: String(d.title || ''),
            description: String(d.description || ''),
            priceEur: Number(d.priceEur || 0),
            negotiable: Boolean(d.negotiable),
            category: d.category as ListingCategory,
            condition: d.condition as ListingCondition,
            city: d.city as SlovakCity,
            deliveryMethod: d.deliveryMethod as DeliveryMethod,
            imageUrl: String(d.imageUrl || ''),
            status: d.status as ListingStatus,
            isPublished: Boolean(d.isPublished),
            createdAt: toDateOrNull(d.createdAt),
            updatedAt: toDateOrNull(d.updatedAt),
          };
        });
        items.sort((a, b) => {
          const tA = a.createdAt ? a.createdAt.getTime() : 0;
          const tB = b.createdAt ? b.createdAt.getTime() : 0;
          return tB - tA;
        });
        setMyListings(items);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'listings'),
    );

    const unsubBuyerOrders = onSnapshot(
      query(collection(db, 'orders'), where('buyerId', '==', uid)),
      (snap) => {
        setBuyerOrders(
          snap.docs.map((docSnap) => {
            const d = docSnap.data();
            return {
              id: docSnap.id,
              listingId: String(d.listingId),
              listingTitle: String(d.listingTitle),
              priceEur: Number(d.priceEur || 0),
              buyerId: String(d.buyerId),
              buyerName: String(d.buyerName),
              buyerPhone: String(d.buyerPhone),
              sellerId: String(d.sellerId),
              sellerName: String(d.sellerName),
              city: String(d.city),
              postalCode: String(d.postalCode),
              deliveryMethod: d.deliveryMethod as OrderDeliveryMethod,
              note: String(d.note || ''),
              status: d.status as OrderStatus,
              createdAt: toDateOrNull(d.createdAt),
              updatedAt: toDateOrNull(d.updatedAt),
            };
          }),
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'orders'),
    );

    const unsubSellerOrders = onSnapshot(
      query(collection(db, 'orders'), where('sellerId', '==', uid)),
      (snap) => {
        setSellerOrders(
          snap.docs.map((docSnap) => {
            const d = docSnap.data();
            return {
              id: docSnap.id,
              listingId: String(d.listingId),
              listingTitle: String(d.listingTitle),
              priceEur: Number(d.priceEur || 0),
              buyerId: String(d.buyerId),
              buyerName: String(d.buyerName),
              buyerPhone: String(d.buyerPhone),
              sellerId: String(d.sellerId),
              sellerName: String(d.sellerName),
              city: String(d.city),
              postalCode: String(d.postalCode),
              deliveryMethod: d.deliveryMethod as OrderDeliveryMethod,
              note: String(d.note || ''),
              status: d.status as OrderStatus,
              createdAt: toDateOrNull(d.createdAt),
              updatedAt: toDateOrNull(d.updatedAt),
            };
          }),
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'orders'),
    );

    const unsubBuyerChats = onSnapshot(
      query(collection(db, 'chats'), where('buyerId', '==', uid)),
      (snap) => {
        setBuyerChats(
          snap.docs.map((docSnap) => {
            const d = docSnap.data();
            return {
              id: docSnap.id,
              listingId: String(d.listingId),
              listingTitle: String(d.listingTitle),
              listingPriceEur: Number(d.listingPriceEur || 0),
              buyerId: String(d.buyerId),
              buyerName: String(d.buyerName),
              sellerId: String(d.sellerId),
              sellerName: String(d.sellerName),
              lastMessage: String(d.lastMessage || ''),
              createdAt: toDateOrNull(d.createdAt),
              updatedAt: toDateOrNull(d.updatedAt),
            };
          }),
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'chats'),
    );

    const unsubSellerChats = onSnapshot(
      query(collection(db, 'chats'), where('sellerId', '==', uid)),
      (snap) => {
        setSellerChats(
          snap.docs.map((docSnap) => {
            const d = docSnap.data();
            return {
              id: docSnap.id,
              listingId: String(d.listingId),
              listingTitle: String(d.listingTitle),
              listingPriceEur: Number(d.listingPriceEur || 0),
              buyerId: String(d.buyerId),
              buyerName: String(d.buyerName),
              sellerId: String(d.sellerId),
              sellerName: String(d.sellerName),
              lastMessage: String(d.lastMessage || ''),
              createdAt: toDateOrNull(d.createdAt),
              updatedAt: toDateOrNull(d.updatedAt),
            };
          }),
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'chats'),
    );

    return () => {
      unsubPublic();
      unsubPrivate();
      unsubFavs();
      unsubMyListings();
      unsubBuyerOrders();
      unsubSellerOrders();
      unsubBuyerChats();
      unsubSellerChats();
    };
  }, [authReady, user]);

  const signInWithGoogle = useCallback(async () => {
    setAuthError(null);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      return result.user;
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Gagal masuk dengan akun Google.';
      if (msg.includes('popup-closed-by-user')) {
        setAuthError('Jendela login ditutup sebelum selesai.');
      } else if (msg.includes('popup-blocked')) {
        setAuthError(
          'Browser memblokir jendela login. Izinkan pop-up atau buka tautan di Chrome/Safari utama.',
        );
      } else {
        setAuthError('Gagal masuk dengan akun Google. Coba lagi.');
      }
      return null;
    }
  }, []);

  const logout = useCallback(async () => {
    await signOut(auth);
  }, []);

  const updateProfileSettings = useCallback(
    async (data: {
      displayName: string;
      city: SlovakCity;
      whatsapp: string;
      postalCode: string;
      defaultPickupNote: string;
    }) => {
      if (!user) throw new Error('Harus masuk terlebih dahulu.');
      const publicPath = `users/${user.uid}`;
      const privatePath = `users/${user.uid}/private/contact`;

      try {
        await updateDoc(doc(db, 'users', user.uid), {
          displayName: data.displayName.trim().slice(0, 80),
          city: data.city,
          photoURL: (user.photoURL || '').slice(0, 500),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, publicPath);
      }

      try {
        await updateDoc(doc(db, 'users', user.uid, 'private', 'contact'), {
          email: (user.email || 'user@example.com').slice(0, 160),
          whatsapp: data.whatsapp.trim().slice(0, 32),
          postalCode: data.postalCode.trim().slice(0, 12),
          defaultPickupNote: data.defaultPickupNote.trim().slice(0, 200),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, privatePath);
      }
    },
    [user],
  );

  const createListing = useCallback(
    async (input: CreateListingInput): Promise<string> => {
      if (!user) throw new Error('Silakan masuk terlebih dahulu.');
      const listingId = generateCleanId('itm');
      const sellerName = (
        publicProfile?.displayName ||
        user.displayName ||
        'Anggota PMI'
      )
        .trim()
        .slice(0, 80);

      try {
        await setDoc(doc(db, 'listings', listingId), {
          sellerId: user.uid,
          sellerName,
          title: input.title.trim().slice(0, 120),
          description: input.description.trim().slice(0, 1500),
          priceEur: Number(input.priceEur),
          negotiable: Boolean(input.negotiable),
          category: input.category,
          condition: input.condition,
          city: input.city,
          deliveryMethod: input.deliveryMethod,
          imageUrl: input.imageUrl.slice(0, 250000),
          status: 'Tersedia',
          isPublished: true,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        return listingId;
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `listings/${listingId}`);
      }
    },
    [publicProfile, user],
  );

  const updateListing = useCallback(
    async (
      listingId: string,
      input: Partial<CreateListingInput> & { status?: ListingStatus },
    ) => {
      if (!user) throw new Error('Silakan masuk terlebih dahulu.');
      const existing = myListings.find((item) => item.id === listingId);
      if (!existing) throw new Error('Iklan tidak ditemukan.');

      try {
        if (
          input.status &&
          Object.keys(input).length === 1
        ) {
          await updateDoc(doc(db, 'listings', listingId), {
            status: input.status,
            updatedAt: serverTimestamp(),
          });
        } else {
          await updateDoc(doc(db, 'listings', listingId), {
            title: (input.title ?? existing.title).trim().slice(0, 120),
            description: (input.description ?? existing.description)
              .trim()
              .slice(0, 1500),
            priceEur: Number(input.priceEur ?? existing.priceEur),
            negotiable: Boolean(input.negotiable ?? existing.negotiable),
            category: input.category ?? existing.category,
            condition: input.condition ?? existing.condition,
            city: input.city ?? existing.city,
            deliveryMethod: input.deliveryMethod ?? existing.deliveryMethod,
            imageUrl: (input.imageUrl ?? existing.imageUrl).slice(0, 250000),
            status: input.status ?? existing.status,
            isPublished: existing.isPublished,
            updatedAt: serverTimestamp(),
          });
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `listings/${listingId}`);
      }
    },
    [myListings, user],
  );

  const deleteListing = useCallback(
    async (listingId: string) => {
      if (!user) throw new Error('Silakan masuk terlebih dahulu.');
      try {
        await deleteDoc(doc(db, 'listings', listingId));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `listings/${listingId}`);
      }
    },
    [user],
  );

  const toggleFavorite = useCallback(
    async (listingId: string) => {
      if (!user) throw new Error('Silakan masuk untuk menyimpan barang.');
      const favRef = doc(db, 'users', user.uid, 'favorites', listingId);
      const path = `users/${user.uid}/favorites/${listingId}`;
      try {
        if (favoriteIds.has(listingId)) {
          await deleteDoc(favRef);
        } else {
          await setDoc(favRef, {
            userId: user.uid,
            listingId,
            createdAt: serverTimestamp(),
          });
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, path);
      }
    },
    [favoriteIds, user],
  );

  const createOrder = useCallback(
    async (input: CreateOrderInput): Promise<string> => {
      if (!user) throw new Error('Silakan masuk untuk membuat pesanan.');
      const orderId = generateCleanId('ord');
      try {
        await setDoc(doc(db, 'orders', orderId), {
          listingId: input.listing.id,
          listingTitle: input.listing.title.slice(0, 120),
          priceEur: Number(input.listing.priceEur),
          buyerId: user.uid,
          buyerName: input.buyerName.trim().slice(0, 80),
          buyerPhone: input.buyerPhone.trim().slice(0, 32),
          sellerId: input.listing.sellerId,
          sellerName: input.listing.sellerName.slice(0, 80),
          city: input.city.trim().slice(0, 60),
          postalCode: input.postalCode.trim().slice(0, 12),
          deliveryMethod: input.deliveryMethod,
          note: input.note.trim().slice(0, 400),
          status: 'Menunggu',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        return orderId;
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `orders/${orderId}`);
      }
    },
    [user],
  );

  const updateOrderStatus = useCallback(
    async (orderId: string, status: OrderStatus) => {
      if (!user) throw new Error('Silakan masuk terlebih dahulu.');
      try {
        await updateDoc(doc(db, 'orders', orderId), {
          status,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `orders/${orderId}`);
      }
    },
    [user],
  );

  const openOrCreateChat = useCallback(
    async (listing: Listing): Promise<string> => {
      if (!user) throw new Error('Silakan masuk untuk mengirim pesan.');
      if (listing.sellerId === user.uid) {
        throw new Error('Tidak dapat mengirim pesan ke iklan sendiri.');
      }
      const chatId = `${listing.id}_${user.uid}`.slice(0, 128);
      const chatRef = doc(db, 'chats', chatId);
      try {
        const snap = await getDoc(chatRef);
        if (!snap.exists()) {
          const buyerName = (
            publicProfile?.displayName ||
            user.displayName ||
            'Pembeli'
          )
            .trim()
            .slice(0, 80);
          await setDoc(chatRef, {
            listingId: listing.id,
            listingTitle: listing.title.slice(0, 120),
            listingPriceEur: Number(listing.priceEur),
            buyerId: user.uid,
            buyerName,
            sellerId: listing.sellerId,
            sellerName: listing.sellerName.slice(0, 80),
            lastMessage: 'Memulai percakapan',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        return chatId;
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `chats/${chatId}`);
      }
    },
    [publicProfile, user],
  );

  const sendMessage = useCallback(
    async (chat: ChatThread, text: string) => {
      if (!user) throw new Error('Silakan masuk untuk mengirim pesan.');
      const trimmed = text.trim().slice(0, 800);
      if (!trimmed) return;

      const msgId = generateCleanId('msg');
      const senderName = (
        publicProfile?.displayName ||
        user.displayName ||
        'Anggota PMI'
      )
        .trim()
        .slice(0, 80);

      try {
        await setDoc(doc(db, 'chats', chat.id, 'messages', msgId), {
          chatId: chat.id,
          senderId: user.uid,
          senderName,
          buyerId: chat.buyerId,
          sellerId: chat.sellerId,
          text: trimmed,
          createdAt: serverTimestamp(),
        });

        await updateDoc(doc(db, 'chats', chat.id), {
          lastMessage: trimmed.slice(0, 500),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(
          err,
          OperationType.WRITE,
          `chats/${chat.id}/messages/${msgId}`,
        );
      }
    },
    [publicProfile, user],
  );

  const orders = useMemo(() => {
    const map = new Map<string, Order>();
    buyerOrders.forEach((o) => map.set(o.id, o));
    sellerOrders.forEach((o) => map.set(o.id, o));
    return Array.from(map.values()).sort((a, b) => {
      const tA = a.createdAt ? a.createdAt.getTime() : 0;
      const tB = b.createdAt ? b.createdAt.getTime() : 0;
      return tB - tA;
    });
  }, [buyerOrders, sellerOrders]);

  const chats = useMemo(() => {
    const map = new Map<string, ChatThread>();
    buyerChats.forEach((c) => map.set(c.id, c));
    sellerChats.forEach((c) => map.set(c.id, c));
    return Array.from(map.values()).sort((a, b) => {
      const tA = a.updatedAt ? a.updatedAt.getTime() : 0;
      const tB = b.updatedAt ? b.updatedAt.getTime() : 0;
      return tB - tA;
    });
  }, [buyerChats, sellerChats]);

  const isUsingShowcaseFallback =
    !listingsLoading && firestoreListings.length === 0;

  const listings = useMemo(() => {
    if (firestoreListings.length > 0) return firestoreListings;
    if (!listingsLoading) return SHOWCASE_LISTINGS;
    return [];
  }, [firestoreListings, listingsLoading]);

  const clearAuthError = useCallback(() => setAuthError(null), []);

  const value = useMemo<MarketplaceContextValue>(
    () => ({
      user,
      authReady,
      publicProfile,
      privateInfo,
      listings,
      myListings,
      isUsingShowcaseFallback,
      listingsLoading,
      favoriteIds,
      orders,
      chats,
      signInWithGoogle,
      logout,
      updateProfileSettings,
      createListing,
      updateListing,
      deleteListing,
      toggleFavorite,
      createOrder,
      updateOrderStatus,
      openOrCreateChat,
      sendMessage,
      authError,
      clearAuthError,
    }),
    [
      user,
      authReady,
      publicProfile,
      privateInfo,
      listings,
      myListings,
      isUsingShowcaseFallback,
      listingsLoading,
      favoriteIds,
      orders,
      chats,
      signInWithGoogle,
      logout,
      updateProfileSettings,
      createListing,
      updateListing,
      deleteListing,
      toggleFavorite,
      createOrder,
      updateOrderStatus,
      openOrCreateChat,
      sendMessage,
      authError,
      clearAuthError,
    ],
  );

  return (
    <MarketplaceContext.Provider value={value}>
      {children}
    </MarketplaceContext.Provider>
  );
}

export function useMarketplace(): MarketplaceContextValue {
  const ctx = useContext(MarketplaceContext);
  if (!ctx) {
    throw new Error('useMarketplace must be used inside MarketplaceProvider');
  }
  return ctx;
}
