export const SLOVAK_CITIES = [
  'Bratislava',
  'Trnava',
  'Nitra',
  'Žilina',
  'Košice',
  'Prešov',
  'Trenčín',
  'Banská Bystrica',
  'Martin',
  'Poprad',
  'Malacky',
  'Senec',
  'Galanta',
  'Nové Zámky',
  'Lainnya',
] as const;

export type SlovakCity = (typeof SLOVAK_CITIES)[number];

export const CATEGORIES = [
  'Elektronik',
  'Perabot & Asrama',
  'Sepeda & Kendaraan',
  'Pakaian Musim Dingin',
  'Bahan & Masakan Indo',
  'Lainnya',
] as const;

export type ListingCategory = (typeof CATEGORIES)[number];

export const CONDITIONS = ['Baru', 'Seperti Baru', 'Layak Pakai'] as const;
export type ListingCondition = (typeof CONDITIONS)[number];

export const DELIVERY_METHODS = [
  'COD / Ketemuan',
  'Packeta / Zásielkovňa',
  'COD atau Packeta',
] as const;
export type DeliveryMethod = (typeof DELIVERY_METHODS)[number];

export const ORDER_DELIVERY_METHODS = [
  'COD / Ketemuan',
  'Packeta / Zásielkovňa',
] as const;
export type OrderDeliveryMethod = (typeof ORDER_DELIVERY_METHODS)[number];

export const LISTING_STATUSES = ['Tersedia', 'Dipesan', 'Terjual'] as const;
export type ListingStatus = (typeof LISTING_STATUSES)[number];

export const ORDER_STATUSES = [
  'Menunggu',
  'Diproses',
  'Selesai',
  'Dibatalkan',
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export interface Listing {
  id: string;
  sellerId: string;
  sellerName: string;
  title: string;
  description: string;
  priceEur: number;
  negotiable: boolean;
  category: ListingCategory;
  condition: ListingCondition;
  city: SlovakCity;
  deliveryMethod: DeliveryMethod;
  imageUrl: string;
  status: ListingStatus;
  isPublished: boolean;
  createdAt: Date | null;
  updatedAt: Date | null;
  isShowcase?: boolean;
}

export interface Order {
  id: string;
  listingId: string;
  listingTitle: string;
  priceEur: number;
  buyerId: string;
  buyerName: string;
  buyerPhone: string;
  sellerId: string;
  sellerName: string;
  city: string;
  postalCode: string;
  deliveryMethod: OrderDeliveryMethod;
  note: string;
  status: OrderStatus;
  createdAt: Date | null;
  updatedAt: Date | null;
}

export interface ChatThread {
  id: string;
  listingId: string;
  listingTitle: string;
  listingPriceEur: number;
  buyerId: string;
  buyerName: string;
  sellerId: string;
  sellerName: string;
  lastMessage: string;
  createdAt: Date | null;
  updatedAt: Date | null;
}

export interface ChatMessage {
  id: string;
  chatId: string;
  senderId: string;
  senderName: string;
  buyerId: string;
  sellerId: string;
  text: string;
  createdAt: Date | null;
}

export interface UserPublicProfile {
  uid: string;
  displayName: string;
  city: SlovakCity;
  photoURL?: string;
  createdAt: Date | null;
  updatedAt: Date | null;
}

export interface UserPrivateInfo {
  uid: string;
  email: string;
  whatsapp?: string;
  postalCode?: string;
  defaultPickupNote?: string;
  updatedAt: Date | null;
}

export const HERO_IMAGE_PATH =
  '/src/assets/images/hero_slovakia_market_1796059822278.jpg';

export const PRESET_IMAGES: { label: string; category: ListingCategory; path: string }[] = [
  {
    label: 'Jaket Musim Dingin',
    category: 'Pakaian Musim Dingin',
    path: '/src/assets/images/item_winter_parka_1796059821948.jpg',
  },
  {
    label: 'Sepeda Komuter',
    category: 'Sepeda & Kendaraan',
    path: '/src/assets/images/item_ebike_commute_1796059822532.jpg',
  },
  {
    label: 'Rice Cooker Digital',
    category: 'Elektronik',
    path: '/src/assets/images/item_rice_cooker_1796059821447.jpg',
  },
  {
    label: 'Bumbu & Dapur Indo',
    category: 'Bahan & Masakan Indo',
    path: '/src/assets/images/item_indonesian_pantry_1796059823371.jpg',
  },
  {
    label: 'Laptop Kerja',
    category: 'Elektronik',
    path: '/src/assets/images/item_laptop_work_1796059823747.jpg',
  },
];

export const SHOWCASE_LISTINGS: Listing[] = [
  {
    id: 'showcase-parka-bratislava',
    sellerId: 'showcase-community',
    sellerName: 'Rizky Pratama',
    title: 'Jaket Parka Musim Dingin Navy (Size L, Tahan -15°C)',
    description:
      'Dipakai satu musim dingin di Bratislava, kondisi sangat bersih tanpa sobek. Cocok untuk kerja shift malam atau perjalanan ke pabrik. Bisa cek langsung di area Ružinov atau kirim via Packeta.',
    priceEur: 45,
    negotiable: true,
    category: 'Pakaian Musim Dingin',
    condition: 'Seperti Baru',
    city: 'Bratislava',
    deliveryMethod: 'COD atau Packeta',
    imageUrl: '/src/assets/images/item_winter_parka_1796059821948.jpg',
    status: 'Tersedia',
    isPublished: true,
    createdAt: null,
    updatedAt: null,
    isShowcase: true,
  },
  {
    id: 'showcase-bike-trnava',
    sellerId: 'showcase-community',
    sellerName: 'Bagus Santoso',
    title: 'Sepeda Lipat Komuter 8-Speed (Lengkap Rak Belakang)',
    description:
      'Ringan dan praktis masuk bagasi mobil atau bus. Rem cakram baru diservis, cocok untuk pulang-pergi mes ke tempat kerja di Trnava dan sekitarnya.',
    priceEur: 165,
    negotiable: true,
    category: 'Sepeda & Kendaraan',
    condition: 'Seperti Baru',
    city: 'Trnava',
    deliveryMethod: 'COD / Ketemuan',
    imageUrl: '/src/assets/images/item_ebike_commute_1796059822532.jpg',
    status: 'Tersedia',
    isPublished: true,
    createdAt: null,
    updatedAt: null,
    isShowcase: true,
  },
  {
    id: 'showcase-ricecooker-nitra',
    sellerId: 'showcase-community',
    sellerName: 'Dewi Anggraini',
    title: 'Rice Cooker Digital Stainless 1.2L (Colokan EU 230V)',
    description:
      'Panci anti lengket masih mulus, ada mode masak cepat dan penghangat otomatis. Colokan standar Eropa (Slovakia) tanpa perlu adaptor tambahan. Siap kirim Z-BOX Packeta.',
    priceEur: 38,
    negotiable: false,
    category: 'Elektronik',
    condition: 'Seperti Baru',
    city: 'Nitra',
    deliveryMethod: 'COD atau Packeta',
    imageUrl: '/src/assets/images/item_rice_cooker_1796059821447.jpg',
    status: 'Tersedia',
    isPublished: true,
    createdAt: null,
    updatedAt: null,
    isShowcase: true,
  },
  {
    id: 'showcase-pantry-zilina',
    sellerId: 'showcase-community',
    sellerName: 'Siti Rahmawati',
    title: 'Paket Bumbu Dapur Nusantara & Sambal Kemasan Segel',
    description:
      'Stok baru tiba: bumbu rendang instan, sambal terasi, ketumbar, kunyit, kemiri, dan kayu manis dalam kemasan rapat. Bisa titip kirim Packeta ke seluruh kota di Slovakia.',
    priceEur: 18,
    negotiable: false,
    category: 'Bahan & Masakan Indo',
    condition: 'Baru',
    city: 'Žilina',
    deliveryMethod: 'Packeta / Zásielkovňa',
    imageUrl: '/src/assets/images/item_indonesian_pantry_1796059823371.jpg',
    status: 'Tersedia',
    isPublished: true,
    createdAt: null,
    updatedAt: null,
    isShowcase: true,
  },
  {
    id: 'showcase-laptop-kosice',
    sellerId: 'showcase-community',
    sellerName: 'Fajar Nugroho',
    title: 'Laptop Ultrabook 14 Inci (16GB RAM / 512GB SSD, QWERTY)',
    description:
      'Layout keyboard US/Internasional (bukan Slovak QWERTZ), baterai tahan 6 jam, charger asli lengkap. Sangat lancar untuk urus dokumen, kursus, dan video call keluarga.',
    priceEur: 340,
    negotiable: true,
    category: 'Elektronik',
    condition: 'Seperti Baru',
    city: 'Košice',
    deliveryMethod: 'COD atau Packeta',
    imageUrl: '/src/assets/images/item_laptop_work_1796059823747.jpg',
    status: 'Tersedia',
    isPublished: true,
    createdAt: null,
    updatedAt: null,
    isShowcase: true,
  },
];
