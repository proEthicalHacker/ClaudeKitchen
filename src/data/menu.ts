export type MenuCategory = 'all' | 'thalis' | 'sabji' | 'roti' | 'rice';

export interface MenuItem {
  id: string;
  name: string;
  category: Exclude<MenuCategory, 'all'>;
  categoryLabel: string;
  price: number;
  portion: string;
  description: string;
  image: string;
  popular?: boolean;
  available?: boolean;
}

export type SocialPlatform =
  | 'instagram'
  | 'facebook'
  | 'youtube'
  | 'twitter'
  | 'whatsapp'
  | 'website';

export interface SocialLink {
  id: string;
  platform: SocialPlatform;
  label: string;
  url: string;
}

export interface KitchenConfig {
  kitchenName: string;
  logoDataUrl: string;
  heroImageDataUrl: string;
  heroTagline: string;
  heroTitle: string;
  heroSubtitle: string;
  whatsappNumber: string;
  upiId: string;
  upiPayeeName: string;
  phonePeNumber: string;
  customQrDataUrl: string;
  deliveryFee: number;
  freeDeliveryAbove: number;
  minOrderAmount: number;
  isAcceptingOrders: boolean;
  closedNotice: string;
  openHours: string;
  serviceArea: string;
  socialLinks: SocialLink[];
}

export interface AdminCredentials {
  username: string;
  password: string;
}

export const DEFAULT_ADMIN_CREDENTIALS: AdminCredentials = {
  username: 'Demo',
  password: 'Demo123',
};

export const DEFAULT_KITCHEN_CONFIG: KitchenConfig = {
  kitchenName: 'Rasoi Ghar',
  logoDataUrl: '',
  heroImageDataUrl: '',
  heroTagline: 'Direct Cloud Kitchen · Pure Vegetarian',
  heroTitle: 'Fresh tawa roti & homestyle sabji, ordered direct.',
  heroSubtitle:
    'Skip third-party commission markups. Choose your freshly cooked daily meal, pay online via QR or PhonePe, and share your screenshot on WhatsApp for instant confirmation.',
  whatsappNumber: '919602168264',
  upiId: 'rasoighar@upi',
  upiPayeeName: 'Rasoi Ghar Kitchen',
  phonePeNumber: '9602168264',
  customQrDataUrl: '',
  deliveryFee: 25,
  freeDeliveryAbove: 299,
  minOrderAmount: 0,
  isAcceptingOrders: true,
  closedNotice: 'Kitchen is currently closed for orders. Please check back during open hours.',
  openHours: '11:00 AM – 10:30 PM',
  serviceArea: 'Local Delivery within 5 km',
  socialLinks: [
    {
      id: 'social-instagram',
      platform: 'instagram',
      label: 'Instagram',
      url: 'https://instagram.com',
    },
    {
      id: 'social-facebook',
      platform: 'facebook',
      label: 'Facebook',
      url: 'https://facebook.com',
    },
    {
      id: 'social-youtube',
      platform: 'youtube',
      label: 'YouTube',
      url: 'https://youtube.com',
    },
  ],
};

const CONFIG_STORAGE_KEY = 'rasoi_ghar_kitchen_config_v1';
const MENU_STORAGE_KEY = 'rasoi_ghar_menu_items_v1';
const ADMIN_CREDS_STORAGE_KEY = 'rasoi_ghar_admin_creds_v1';
const CART_STORAGE_KEY = 'rasoi_ghar_cart_v1';

export const IMAGES = {
  thali: '/src/assets/images/hero_indian_thali_1795707350439.jpg',
  paneer: '/src/assets/images/dish_paneer_masala_1795707352559.jpg',
  dal: '/src/assets/images/dal_tadka_homestyle_1795711078829.jpg',
  roti: '/src/assets/images/tawa_phulka_roti_1795711079751.jpg',
  sabji: '/src/assets/images/aloo_gobhi_sabji_1795711079720.jpg',
  rice: '/src/assets/images/jeera_rice_raita_1795711080856.jpg',
} as const;

export const PRESET_DISH_IMAGES: { label: string; src: string }[] = [
  { label: 'Deluxe Thali', src: IMAGES.thali },
  { label: 'Paneer Sabji', src: IMAGES.paneer },
  { label: 'Dal Tadka', src: IMAGES.dal },
  { label: 'Tawa Roti', src: IMAGES.roti },
  { label: 'Dry Sabji', src: IMAGES.sabji },
  { label: 'Rice & Raita', src: IMAGES.rice },
];

export const CATEGORIES: { id: MenuCategory; label: string }[] = [
  { id: 'all', label: 'All Menu' },
  { id: 'thalis', label: 'Thalis & Combos' },
  { id: 'sabji', label: 'Sabji & Dal' },
  { id: 'roti', label: 'Roti & Breads' },
  { id: 'rice', label: 'Rice & Sides' },
];

export const CATEGORY_LABELS: Record<Exclude<MenuCategory, 'all'>, string> = {
  thalis: 'Thalis & Combos',
  sabji: 'Sabji & Dal',
  roti: 'Roti & Breads',
  rice: 'Rice & Sides',
};

export const MENU_ITEMS: MenuItem[] = [
  {
    id: 'deluxe-thali',
    name: 'Ghar Ka Deluxe Thali',
    category: 'thalis',
    categoryLabel: 'Thalis & Combos',
    price: 189,
    portion: 'Full Meal · Serves 1',
    description:
      '4 desi ghee tawa rotis, paneer butter masala, yellow dal tadka, jeera rice, kachumber salad, and pickle.',
    image: IMAGES.thali,
    popular: true,
    available: true,
  },
  {
    id: 'daily-roti-sabji-combo',
    name: 'Daily Roti Sabji Combo',
    category: 'thalis',
    categoryLabel: 'Thalis & Combos',
    price: 129,
    portion: 'Everyday Meal · Serves 1',
    description:
      '4 soft whole-wheat tawa rotis paired with homestyle aloo gobhi matar, yellow dal tadka, and fresh salad.',
    image: IMAGES.sabji,
    popular: true,
    available: true,
  },
  {
    id: 'paneer-roti-box',
    name: 'Paneer & 4 Ghee Roti Box',
    category: 'thalis',
    categoryLabel: 'Thalis & Combos',
    price: 159,
    portion: 'Combo Box · Serves 1',
    description:
      'Rich paneer butter masala served with 4 freshly puffed ghee tawa phulkas and sliced onion-lemon.',
    image: IMAGES.paneer,
    available: true,
  },
  {
    id: 'paneer-butter-masala',
    name: 'Paneer Butter Masala',
    category: 'sabji',
    categoryLabel: 'Sabji & Dal',
    price: 170,
    portion: '300 ml · Serves 1–2',
    description:
      'Soft cottage cheese cubes simmered in velvety tomato-cashew gravy finished with kasuri methi and butter.',
    image: IMAGES.paneer,
    popular: true,
    available: true,
  },
  {
    id: 'yellow-dal-tadka',
    name: 'Desi Ghee Dal Tadka',
    category: 'sabji',
    categoryLabel: 'Sabji & Dal',
    price: 110,
    portion: '300 ml · Serves 1–2',
    description:
      'Slow-cooked arhar dal tempered with pure desi ghee, roasted cumin, whole red chilli, and crispy garlic.',
    image: IMAGES.dal,
    popular: true,
    available: true,
  },
  {
    id: 'aloo-gobhi-matar',
    name: 'Aloo Gobhi Matar Sabji',
    category: 'sabji',
    categoryLabel: 'Sabji & Dal',
    price: 120,
    portion: '300 ml · Dry Sabji',
    description:
      'Homestyle spiced cauliflower florets, golden potatoes, and green peas tossed with cumin and ginger.',
    image: IMAGES.sabji,
    available: true,
  },
  {
    id: 'kadhai-paneer',
    name: 'Homestyle Kadhai Paneer',
    category: 'sabji',
    categoryLabel: 'Sabji & Dal',
    price: 175,
    portion: '300 ml · Serves 1–2',
    description:
      'Fresh paneer and crisp capsicum tossed in freshly ground coriander-peppercorn masala gravy.',
    image: IMAGES.paneer,
    available: true,
  },
  {
    id: 'dal-fry-homestyle',
    name: 'Punjabi Dal Fry',
    category: 'sabji',
    categoryLabel: 'Sabji & Dal',
    price: 105,
    portion: '300 ml · Serves 1–2',
    description:
      'Comforting yellow lentil stew sauteed with caramelized onions, ripe tomatoes, and fresh coriander.',
    image: IMAGES.dal,
    available: true,
  },
  {
    id: 'ghee-tawa-roti-4',
    name: 'Desi Ghee Tawa Roti (4 pcs)',
    category: 'roti',
    categoryLabel: 'Roti & Breads',
    price: 55,
    portion: '4 Pieces · 100% Atta',
    description:
      'Freshly puffed whole-wheat tawa phulkas brushed lightly with pure homemade desi ghee.',
    image: IMAGES.roti,
    popular: true,
    available: true,
  },
  {
    id: 'plain-tawa-roti-4',
    name: 'Plain Tawa Phulka (4 pcs)',
    category: 'roti',
    categoryLabel: 'Roti & Breads',
    price: 45,
    portion: '4 Pieces · Zero Oil',
    description:
      'Light, soft everyday whole-wheat rotis cooked fresh on an iron tawa with no oil or maida.',
    image: IMAGES.roti,
    available: true,
  },
  {
    id: 'jeera-rice',
    name: 'Basmati Jeera Rice',
    category: 'rice',
    categoryLabel: 'Rice & Sides',
    price: 90,
    portion: '350 g · Serves 1–2',
    description:
      'Fluffy long-grain basmati rice tempered with toasted cumin seeds and garnished with fresh cilantro.',
    image: IMAGES.rice,
    available: true,
  },
  {
    id: 'boondi-raita-salad',
    name: 'Boondi Raita & Onion Salad',
    category: 'rice',
    categoryLabel: 'Rice & Sides',
    price: 55,
    portion: '200 ml · Fresh Side',
    description:
      'Chilled whisked curd folded with crisp gram-flour boondi, roasted jeera powder, and sliced onion rings.',
    image: IMAGES.rice,
    available: true,
  },
];

export function loadKitchenConfig(): KitchenConfig {
  try {
    const raw = window.localStorage.getItem(CONFIG_STORAGE_KEY);
    if (!raw) return DEFAULT_KITCHEN_CONFIG;
    const parsed = JSON.parse(raw) as Partial<KitchenConfig>;
    const normalizedPhone =
      !parsed.whatsappNumber || parsed.whatsappNumber === '919876543210'
        ? DEFAULT_KITCHEN_CONFIG.whatsappNumber
        : parsed.whatsappNumber;
    const normalizedHeroSubtitle =
      !parsed.heroSubtitle || parsed.heroSubtitle.toLowerCase().includes('cash on delivery')
        ? DEFAULT_KITCHEN_CONFIG.heroSubtitle
        : parsed.heroSubtitle;
    return {
      ...DEFAULT_KITCHEN_CONFIG,
      ...parsed,
      whatsappNumber: normalizedPhone,
      heroSubtitle: normalizedHeroSubtitle,
      heroImageDataUrl:
        typeof parsed.heroImageDataUrl === 'string' ? parsed.heroImageDataUrl : '',
      phonePeNumber:
        typeof parsed.phonePeNumber === 'string'
          ? parsed.phonePeNumber
          : DEFAULT_KITCHEN_CONFIG.phonePeNumber,
      customQrDataUrl:
        typeof parsed.customQrDataUrl === 'string' ? parsed.customQrDataUrl : '',
      deliveryFee:
        typeof parsed.deliveryFee === 'number' && !Number.isNaN(parsed.deliveryFee)
          ? Math.max(0, parsed.deliveryFee)
          : DEFAULT_KITCHEN_CONFIG.deliveryFee,
      freeDeliveryAbove:
        typeof parsed.freeDeliveryAbove === 'number' && !Number.isNaN(parsed.freeDeliveryAbove)
          ? Math.max(0, parsed.freeDeliveryAbove)
          : DEFAULT_KITCHEN_CONFIG.freeDeliveryAbove,
      minOrderAmount:
        typeof parsed.minOrderAmount === 'number' && !Number.isNaN(parsed.minOrderAmount)
          ? Math.max(0, parsed.minOrderAmount)
          : DEFAULT_KITCHEN_CONFIG.minOrderAmount,
      isAcceptingOrders: parsed.isAcceptingOrders !== false,
      closedNotice:
        typeof parsed.closedNotice === 'string' && parsed.closedNotice.trim().length > 0
          ? parsed.closedNotice
          : DEFAULT_KITCHEN_CONFIG.closedNotice,
      socialLinks: Array.isArray(parsed.socialLinks)
        ? parsed.socialLinks
        : DEFAULT_KITCHEN_CONFIG.socialLinks,
    };
  } catch {
    return DEFAULT_KITCHEN_CONFIG;
  }
}

export function saveKitchenConfig(config: KitchenConfig): boolean {
  try {
    window.localStorage.setItem(CONFIG_STORAGE_KEY, JSON.stringify(config));
    return true;
  } catch {
    return false;
  }
}

export function loadMenuItems(): MenuItem[] {
  try {
    const raw = window.localStorage.getItem(MENU_STORAGE_KEY);
    if (!raw) return MENU_ITEMS;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return MENU_ITEMS;
    return parsed.map((item: MenuItem) => ({
      ...item,
      available: item.available !== false,
    }));
  } catch {
    return MENU_ITEMS;
  }
}

export function saveMenuItems(items: MenuItem[]): boolean {
  try {
    window.localStorage.setItem(MENU_STORAGE_KEY, JSON.stringify(items));
    return true;
  } catch {
    return false;
  }
}

export function loadAdminCredentials(): AdminCredentials {
  try {
    const raw = window.localStorage.getItem(ADMIN_CREDS_STORAGE_KEY);
    if (!raw) return DEFAULT_ADMIN_CREDENTIALS;
    const parsed = JSON.parse(raw) as Partial<AdminCredentials>;
    if (parsed.username && parsed.password) {
      return {
        username: parsed.username,
        password: parsed.password,
      };
    }
    return DEFAULT_ADMIN_CREDENTIALS;
  } catch {
    return DEFAULT_ADMIN_CREDENTIALS;
  }
}

export function saveAdminCredentials(creds: AdminCredentials): boolean {
  try {
    window.localStorage.setItem(ADMIN_CREDS_STORAGE_KEY, JSON.stringify(creds));
    return true;
  } catch {
    return false;
  }
}

export function loadCartQuantities(): Record<string, number> {
  try {
    const raw = window.localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const cleaned: Record<string, number> = {};
    Object.entries(parsed).forEach(([id, qty]) => {
      if (typeof qty === 'number' && Number.isFinite(qty) && qty > 0) {
        cleaned[id] = Math.min(99, Math.floor(qty));
      }
    });
    return cleaned;
  } catch {
    return {};
  }
}

export function saveCartQuantities(quantities: Record<string, number>): void {
  try {
    window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(quantities));
  } catch {
    // Ignore storage quota errors for cart cache
  }
}
