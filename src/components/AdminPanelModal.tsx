import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  Check,
  ExternalLink,
  Eye,
  EyeOff,
  ImagePlus,
  KeyRound,
  Lock,
  LogOut,
  MessageCircle,
  Pencil,
  Plus,
  QrCode,
  RotateCcw,
  Search,
  Smartphone,
  Store,
  Trash2,
  Upload,
  UtensilsCrossed,
  Wallet,
  X,
} from 'lucide-react';
import {
  CATEGORY_LABELS,
  DEFAULT_KITCHEN_CONFIG,
  IMAGES,
  MENU_ITEMS,
  PRESET_DISH_IMAGES,
  type AdminCredentials,
  type KitchenConfig,
  type MenuCategory,
  type MenuItem,
  type SocialLink,
  type SocialPlatform,
} from '../data/menu';
import {
  buildUpiUri,
  buildWhatsAppUrl,
  formatRupees,
  sanitizePhoneDigits,
} from '../utils/whatsapp';
import { SocialIcon, normalizeSafeUrl } from './SocialIcon';

interface AdminPanelModalProps {
  isOpen: boolean;
  onClose: () => void;
  config: KitchenConfig;
  menuItems: MenuItem[];
  credentials: AdminCredentials;
  onSaveConfig: (next: KitchenConfig) => boolean;
  onSaveMenuItems: (next: MenuItem[]) => boolean;
  onSaveCredentials: (next: AdminCredentials) => boolean;
}

type AdminTab = 'payments' | 'menu' | 'brand' | 'account';
type DishCategory = Exclude<MenuCategory, 'all'>;

interface DishDraft {
  id: string | null;
  name: string;
  category: DishCategory;
  price: string;
  portion: string;
  description: string;
  image: string;
  popular: boolean;
  available: boolean;
}

const EMPTY_DISH_DRAFT: DishDraft = {
  id: null,
  name: '',
  category: 'sabji',
  price: '',
  portion: 'Serves 1–2',
  description: '',
  image: IMAGES.sabji,
  popular: false,
  available: true,
};

interface ImageOptimizeOptions {
  maxSide: number;
  quality?: number;
  preserveTransparency?: boolean;
}

function readOptimizedImageAsDataUrl(
  file: File,
  options: ImageOptimizeOptions,
): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('Please select a valid image file (PNG, JPG, WebP, or SVG).'));
      return;
    }
    if (file.size > 6_000_000) {
      reject(new Error('Image is too large. Please pick an image under 6 MB.'));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') {
        reject(new Error('Could not read selected image.'));
        return;
      }
      const rawDataUrl = reader.result;
      if (file.type === 'image/svg+xml' || file.size <= 160_000) {
        resolve(rawDataUrl);
        return;
      }
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, options.maxSide / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(rawDataUrl);
          return;
        }
        if (!options.preserveTransparency) {
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, width, height);
        }
        ctx.drawImage(img, 0, 0, width, height);
        const outputMime = options.preserveTransparency ? 'image/png' : 'image/jpeg';
        resolve(canvas.toDataURL(outputMime, options.quality ?? 0.85));
      };
      img.onerror = () => resolve(rawDataUrl);
      img.src = rawDataUrl;
    };
    reader.onerror = () => reject(new Error('Could not read selected image.'));
    reader.readAsDataURL(file);
  });
}

export function AdminPanelModal({
  isOpen,
  onClose,
  config,
  menuItems,
  credentials,
  onSaveConfig,
  onSaveMenuItems,
  onSaveCredentials,
}: AdminPanelModalProps) {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [activeTab, setActiveTab] = useState<AdminTab>('payments');

  // Login form state
  const [loginUser, setLoginUser] = useState('');
  const [loginPass, setLoginPass] = useState('');
  const [showLoginPass, setShowLoginPass] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  // Brand & Payment config draft state
  const [configDraft, setConfigDraft] = useState<KitchenConfig>(config);
  const [brandMessage, setBrandMessage] = useState<string | null>(null);
  const [brandError, setBrandError] = useState<string | null>(null);
  const [paymentMessage, setPaymentMessage] = useState<string | null>(null);
  const [paymentError, setPaymentError] = useState<string | null>(null);

  // Menu editor state
  const [isEditingDish, setIsEditingDish] = useState(false);
  const [dishDraft, setDishDraft] = useState<DishDraft>(EMPTY_DISH_DRAFT);
  const [dishError, setDishError] = useState<string | null>(null);
  const [menuNotice, setMenuNotice] = useState<string | null>(null);
  const [menuError, setMenuError] = useState<string | null>(null);
  const [menuSearch, setMenuSearch] = useState('');
  const [confirmResetMenu, setConfirmResetMenu] = useState(false);

  // Credentials change form state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newUsername, setNewUsername] = useState(credentials.username);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [credsError, setCredsError] = useState<string | null>(null);
  const [credsNotice, setCredsNotice] = useState<string | null>(null);

  const logoInputRef = useRef<HTMLInputElement>(null);
  const heroImageInputRef = useRef<HTMLInputElement>(null);
  const dishImageInputRef = useRef<HTMLInputElement>(null);
  const customQrInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setConfigDraft(config);
      setNewUsername(credentials.username);
      setLoginError(null);
      setBrandMessage(null);
      setBrandError(null);
      setPaymentMessage(null);
      setPaymentError(null);
      setMenuNotice(null);
      setMenuError(null);
      setCredsError(null);
      setCredsNotice(null);
      setConfirmResetMenu(false);
    }
  }, [isOpen, config, credentials.username]);

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleLogin = (e: FormEvent) => {
    e.preventDefault();
    if (loginUser.trim() === credentials.username && loginPass === credentials.password) {
      setIsAuthenticated(true);
      setLoginError(null);
      setLoginPass('');
    } else {
      setLoginError('Invalid username or password. Please try again.');
    }
  };

  const handleSignOut = () => {
    setIsAuthenticated(false);
    setLoginUser('');
    setLoginPass('');
    setIsEditingDish(false);
    setActiveTab('payments');
  };

  // --- Brand & Socials Handlers ---
  const handleLogoUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBrandError(null);
    try {
      const dataUrl = await readOptimizedImageAsDataUrl(file, {
        maxSide: 320,
        quality: 0.88,
        preserveTransparency: file.type === 'image/png' || file.type === 'image/webp',
      });
      setConfigDraft((prev) => ({ ...prev, logoDataUrl: dataUrl }));
    } catch (err) {
      setBrandError(err instanceof Error ? err.message : 'Logo upload failed.');
    } finally {
      if (logoInputRef.current) logoInputRef.current.value = '';
    }
  };

  const handleHeroImageUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBrandError(null);
    try {
      const dataUrl = await readOptimizedImageAsDataUrl(file, {
        maxSide: 1200,
        quality: 0.82,
      });
      setConfigDraft((prev) => ({ ...prev, heroImageDataUrl: dataUrl }));
    } catch (err) {
      setBrandError(err instanceof Error ? err.message : 'Hero photo upload failed.');
    } finally {
      if (heroImageInputRef.current) heroImageInputRef.current.value = '';
    }
  };

  const handleAddSocialLink = () => {
    const newLink: SocialLink = {
      id: `social-${Date.now()}`,
      platform: 'instagram',
      label: 'Instagram',
      url: '',
    };
    setConfigDraft((prev) => ({
      ...prev,
      socialLinks: [...prev.socialLinks, newLink],
    }));
  };

  const handleUpdateSocialLink = (
    id: string,
    patch: Partial<Pick<SocialLink, 'platform' | 'label' | 'url'>>,
  ) => {
    setConfigDraft((prev) => ({
      ...prev,
      socialLinks: prev.socialLinks.map((link) =>
        link.id === id ? { ...link, ...patch } : link,
      ),
    }));
  };

  const handleRemoveSocialLink = (id: string) => {
    setConfigDraft((prev) => ({
      ...prev,
      socialLinks: prev.socialLinks.filter((link) => link.id !== id),
    }));
  };

  const handleSaveBrand = (e: FormEvent) => {
    e.preventDefault();
    setBrandError(null);
    setBrandMessage(null);

    const cleanedSocials: SocialLink[] = [];
    for (const link of configDraft.socialLinks) {
      const rawUrl = link.url.trim();
      if (!rawUrl) continue;
      const safeUrl = normalizeSafeUrl(rawUrl);
      if (!safeUrl) {
        setBrandError(`Invalid social media URL for "${link.label || link.platform}".`);
        return;
      }
      cleanedSocials.push({
        ...link,
        label: link.label.trim() || link.platform,
        url: safeUrl,
      });
    }

    // Only update brand/storefront fields so unsaved payment tab drafts never bleed over
    const nextConfig: KitchenConfig = {
      ...config,
      kitchenName: configDraft.kitchenName.trim() || DEFAULT_KITCHEN_CONFIG.kitchenName,
      logoDataUrl: configDraft.logoDataUrl,
      heroImageDataUrl: configDraft.heroImageDataUrl,
      heroTagline: configDraft.heroTagline.trim() || DEFAULT_KITCHEN_CONFIG.heroTagline,
      heroTitle: configDraft.heroTitle.trim() || DEFAULT_KITCHEN_CONFIG.heroTitle,
      heroSubtitle: configDraft.heroSubtitle.trim() || DEFAULT_KITCHEN_CONFIG.heroSubtitle,
      openHours: configDraft.openHours.trim() || DEFAULT_KITCHEN_CONFIG.openHours,
      serviceArea: configDraft.serviceArea.trim() || DEFAULT_KITCHEN_CONFIG.serviceArea,
      isAcceptingOrders: configDraft.isAcceptingOrders,
      closedNotice: configDraft.closedNotice.trim() || DEFAULT_KITCHEN_CONFIG.closedNotice,
      socialLinks: cleanedSocials,
    };

    const saved = onSaveConfig(nextConfig);
    if (!saved) {
      setBrandError(
        'Browser storage is full. Please upload smaller images or remove unused custom photos.',
      );
      return;
    }

    setConfigDraft((prev) => ({ ...prev, ...nextConfig }));
    setBrandMessage('Brand, hero photo, kitchen status & social links updated.');
    window.setTimeout(() => setBrandMessage(null), 3500);
  };

  // --- Direct WhatsApp Number, Custom QR & PhonePe Settings Handler ---
  const handleCustomQrUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPaymentError(null);
    try {
      const dataUrl = await readOptimizedImageAsDataUrl(file, {
        maxSide: 680,
        quality: 0.88,
      });
      setConfigDraft((prev) => ({ ...prev, customQrDataUrl: dataUrl }));
    } catch (err) {
      setPaymentError(err instanceof Error ? err.message : 'QR image upload failed.');
    } finally {
      if (customQrInputRef.current) customQrInputRef.current.value = '';
    }
  };

  const handleSavePayments = (e: FormEvent) => {
    e.preventDefault();
    setPaymentError(null);
    setPaymentMessage(null);

    const cleanDigits = sanitizePhoneDigits(configDraft.whatsappNumber);
    if (cleanDigits.length < 10 || cleanDigits.length > 15) {
      setPaymentError('Enter a valid WhatsApp number (e.g. 919602168264 or 10-digit mobile).');
      return;
    }

    const trimmedUpi = configDraft.upiId.trim();
    if (trimmedUpi && !trimmedUpi.includes('@')) {
      setPaymentError(
        'Enter a valid UPI ID containing "@" (e.g. mykitchen@ybl) or leave it blank if using Custom QR / PhonePe.',
      );
      return;
    }

    const cleanPhonePe = sanitizePhoneDigits(configDraft.phonePeNumber);
    if (configDraft.phonePeNumber.trim() && (cleanPhonePe.length < 10 || cleanPhonePe.length > 12)) {
      setPaymentError('Enter a valid 10-digit PhonePe mobile number (or leave it blank to hide).');
      return;
    }

    if (!configDraft.customQrDataUrl && !trimmedUpi && !cleanPhonePe) {
      setPaymentError(
        'Add at least one online payment option (Custom QR, PhonePe Number, or UPI ID) so customers can pay.',
      );
      return;
    }

    const formattedWhatsApp = cleanDigits.length === 10 ? `91${cleanDigits}` : cleanDigits;
    const formattedPhonePe =
      cleanPhonePe.length === 12 && cleanPhonePe.startsWith('91')
        ? cleanPhonePe.slice(2)
        : cleanPhonePe;

    // Only update payment & order fields so unsaved brand tab drafts never bleed over
    const nextConfig: KitchenConfig = {
      ...config,
      whatsappNumber: formattedWhatsApp,
      upiId: trimmedUpi,
      upiPayeeName:
        configDraft.upiPayeeName.trim() ||
        config.kitchenName.trim() ||
        DEFAULT_KITCHEN_CONFIG.upiPayeeName,
      phonePeNumber: formattedPhonePe,
      customQrDataUrl: configDraft.customQrDataUrl || '',
      deliveryFee: Math.max(0, Number(configDraft.deliveryFee) || 0),
      freeDeliveryAbove: Math.max(0, Number(configDraft.freeDeliveryAbove) || 0),
      minOrderAmount: Math.max(0, Number(configDraft.minOrderAmount) || 0),
    };

    const saved = onSaveConfig(nextConfig);
    if (!saved) {
      setPaymentError(
        'Browser storage is full. Please upload a smaller QR image or remove unused custom photos.',
      );
      return;
    }

    setConfigDraft((prev) => ({ ...prev, ...nextConfig }));
    setPaymentMessage(
      `Saved! Orders redirect to WhatsApp +${formattedWhatsApp} and Online Payment settings are live.`,
    );
    window.setTimeout(() => setPaymentMessage(null), 4000);
  };

  // --- Menu Item Handlers ---
  const openAddDish = () => {
    setDishDraft(EMPTY_DISH_DRAFT);
    setDishError(null);
    setMenuError(null);
    setIsEditingDish(true);
  };

  const openEditDish = (item: MenuItem) => {
    setDishDraft({
      id: item.id,
      name: item.name,
      category: item.category,
      price: String(item.price),
      portion: item.portion,
      description: item.description,
      image: item.image,
      popular: Boolean(item.popular),
      available: item.available !== false,
    });
    setDishError(null);
    setMenuError(null);
    setIsEditingDish(true);
  };

  const handleDishImageUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setDishError(null);
    try {
      const dataUrl = await readOptimizedImageAsDataUrl(file, {
        maxSide: 720,
        quality: 0.82,
      });
      setDishDraft((prev) => ({ ...prev, image: dataUrl }));
    } catch (err) {
      setDishError(err instanceof Error ? err.message : 'Image upload failed.');
    } finally {
      if (dishImageInputRef.current) dishImageInputRef.current.value = '';
    }
  };

  const handleSaveDish = (e: FormEvent) => {
    e.preventDefault();
    setDishError(null);
    setMenuError(null);
    const trimmedName = dishDraft.name.trim();
    const numericPrice = Number(dishDraft.price);

    if (trimmedName.length < 2) {
      setDishError('Please enter a dish name.');
      return;
    }
    if (Number.isNaN(numericPrice) || numericPrice <= 0) {
      setDishError('Please enter a valid price greater than ₹0.');
      return;
    }

    const nextItem: MenuItem = {
      id: dishDraft.id ?? `dish-${Date.now()}`,
      name: trimmedName,
      category: dishDraft.category,
      categoryLabel: CATEGORY_LABELS[dishDraft.category],
      price: Math.round(numericPrice),
      portion: dishDraft.portion.trim() || 'Serves 1',
      description:
        dishDraft.description.trim() || 'Freshly prepared homestyle dish from our kitchen.',
      image: dishDraft.image || IMAGES.sabji,
      popular: dishDraft.popular,
      available: dishDraft.available,
    };

    const nextList = dishDraft.id
      ? menuItems.map((m) => (m.id === dishDraft.id ? nextItem : m))
      : [nextItem, ...menuItems];

    const saved = onSaveMenuItems(nextList);
    if (!saved) {
      setDishError(
        'Browser storage is full. Please choose a preset photo or upload a smaller image.',
      );
      return;
    }

    setIsEditingDish(false);
    setDishDraft(EMPTY_DISH_DRAFT);
    setMenuNotice(
      dishDraft.id ? `Updated "${nextItem.name}".` : `Added "${nextItem.name}" to menu.`,
    );
    window.setTimeout(() => setMenuNotice(null), 3000);
  };

  const handleToggleDishAvailability = (itemId: string) => {
    const nextList = menuItems.map((m) =>
      m.id === itemId ? { ...m, available: m.available === false ? true : false } : m,
    );
    const saved = onSaveMenuItems(nextList);
    if (!saved) {
      setMenuError('Could not save menu change because browser storage is full.');
    }
  };

  const handleDeleteDish = (itemId: string) => {
    const target = menuItems.find((m) => m.id === itemId);
    const nextList = menuItems.filter((m) => m.id !== itemId);
    onSaveMenuItems(nextList);
    if (target) {
      setMenuNotice(`Removed "${target.name}" from menu.`);
      window.setTimeout(() => setMenuNotice(null), 3000);
    }
  };

  const handleResetDefaultMenu = () => {
    onSaveMenuItems(MENU_ITEMS);
    setConfirmResetMenu(false);
    setMenuError(null);
    setMenuNotice('Default menu items restored.');
    window.setTimeout(() => setMenuNotice(null), 3000);
  };

  // --- Credentials Change Handler ---
  const handleSaveCredentials = (e: FormEvent) => {
    e.preventDefault();
    setCredsError(null);
    setCredsNotice(null);

    if (currentPassword !== credentials.password) {
      setCredsError('Current password does not match.');
      return;
    }
    if (newUsername.trim().length < 2) {
      setCredsError('Username must be at least 2 characters.');
      return;
    }
    if (newPassword.length < 4) {
      setCredsError('New password must be at least 4 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setCredsError('New password and confirmation do not match.');
      return;
    }

    onSaveCredentials({
      username: newUsername.trim(),
      password: newPassword,
    });
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setCredsNotice('Admin username and password updated successfully.');
    window.setTimeout(() => setCredsNotice(null), 4000);
  };

  const previewUpiUri = buildUpiUri({
    upiId: configDraft.upiId || config.upiId,
    payeeName: configDraft.upiPayeeName || configDraft.kitchenName || config.kitchenName,
    amount: 150,
    orderId: 'TEST',
  });

  const cleanDraftDigits = sanitizePhoneDigits(configDraft.whatsappNumber);
  const previewWhatsAppNumber =
    cleanDraftDigits.length === 10 ? `91${cleanDraftDigits}` : cleanDraftDigits;
  const testWhatsAppLink = buildWhatsAppUrl(
    previewWhatsAppNumber || DEFAULT_KITCHEN_CONFIG.whatsappNumber,
    `*Test Order — ${configDraft.kitchenName || config.kitchenName}*\nWhatsApp order redirect is working properly!`,
  );

  // --- Render Login Screen ---
  if (!isAuthenticated) {
    return (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[1px]"
        role="dialog"
        aria-modal="true"
        aria-label="Admin Panel Login"
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
      >
        <div className="w-full max-w-md overflow-hidden rounded-2xl border border-[#E5E5E0] bg-white shadow-2xl">
          <div className="flex items-center justify-between border-b border-[#E5E5E0] px-6 py-4">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#F7F7F5] text-[#1A1918]">
                <Lock className="h-4 w-4" />
              </div>
              <div>
                <h2 className="font-display text-lg font-semibold text-[#1A1918]">
                  Owner Admin Panel
                </h2>
                <p className="text-xs text-[#63615C]">
                  Manage WhatsApp number, menu, prices &amp; logo
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg text-[#63615C] hover:bg-[#F7F7F5] hover:text-[#1A1918]"
              aria-label="Close admin login"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <form onSubmit={handleLogin} className="space-y-4 px-6 py-6">
            <div>
              <label
                htmlFor="admin-login-user"
                className="mb-1 block text-xs font-medium text-[#4A4844]"
              >
                Username
              </label>
              <input
                id="admin-login-user"
                type="text"
                autoComplete="username"
                value={loginUser}
                onChange={(e) => {
                  setLoginUser(e.target.value);
                  if (loginError) setLoginError(null);
                }}
                placeholder="Enter admin username"
                className="w-full rounded-lg border border-[#D8D6CE] px-3.5 py-2.5 text-sm text-[#1A1918] placeholder:text-[#9A968E] focus:border-[#1A1918] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="admin-login-pass"
                className="mb-1 block text-xs font-medium text-[#4A4844]"
              >
                Password
              </label>
              <div className="relative">
                <input
                  id="admin-login-pass"
                  type={showLoginPass ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={loginPass}
                  onChange={(e) => {
                    setLoginPass(e.target.value);
                    if (loginError) setLoginError(null);
                  }}
                  placeholder="Enter admin password"
                  className="w-full rounded-lg border border-[#D8D6CE] py-2.5 pr-10 pl-3.5 text-sm text-[#1A1918] placeholder:text-[#9A968E] focus:border-[#1A1918] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowLoginPass((v) => !v)}
                  className="absolute top-1/2 right-2.5 flex h-8 w-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded text-[#63615C] hover:text-[#1A1918]"
                  aria-label={showLoginPass ? 'Hide password' : 'Show password'}
                >
                  {showLoginPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {loginError && (
              <p className="text-xs font-medium text-[#B93815]" role="alert">
                {loginError}
              </p>
            )}

            <button
              type="submit"
              className="flex min-h-[44px] w-full cursor-pointer items-center justify-center rounded-lg bg-[#1A1918] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#B93815] whitespace-nowrap"
            >
              Sign In to Admin Panel
            </button>

            <p className="text-center text-xs text-[#63615C]">
              Authorized kitchen owner access only.
            </p>
          </form>
        </div>
      </div>
    );
  }

  // --- Render Authenticated Admin Dashboard ---
  const tabs: { id: AdminTab; label: string; icon: typeof UtensilsCrossed }[] = [
    { id: 'payments', label: 'WhatsApp & UPI', icon: Wallet },
    { id: 'menu', label: 'Menu & Prices', icon: UtensilsCrossed },
    { id: 'brand', label: 'Brand & Logo', icon: Store },
    { id: 'account', label: 'Login Credentials', icon: KeyRound },
  ];

  const filteredAdminMenu = menuItems.filter((item) => {
    const q = menuSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      item.name.toLowerCase().includes(q) ||
      item.categoryLabel.toLowerCase().includes(q) ||
      item.portion.toLowerCase().includes(q)
    );
  });

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-0 backdrop-blur-[1px] sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Kitchen Admin Dashboard"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex h-[100dvh] w-full max-w-4xl flex-col overflow-hidden rounded-none border-[#E5E5E0] bg-white shadow-2xl sm:h-[90dvh] sm:rounded-2xl sm:border">
        {/* Top Bar */}
        <div className="flex items-center justify-between gap-3 border-b border-[#E5E5E0] px-4 py-3.5 sm:px-6 sm:py-4">
          <div className="min-w-0">
            <h2 className="truncate font-display text-lg font-semibold text-[#1A1918] sm:text-xl">
              Admin Panel · {config.kitchenName}
            </h2>
            <p className="truncate text-xs text-[#63615C]">
              Signed in as {credentials.username} · Changes apply instantly
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-lg border border-[#E5E5E0] px-3 py-1.5 text-xs font-medium text-[#63615C] hover:border-[#1A1918] hover:text-[#1A1918] whitespace-nowrap"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg text-[#63615C] hover:bg-[#F7F7F5] hover:text-[#1A1918]"
              aria-label="Close admin panel"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="overflow-x-auto border-b border-[#E5E5E0] bg-[#F7F7F5] px-4 py-2.5 sm:px-6">
          <div className="inline-flex items-center gap-1.5" role="tablist">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => {
                    setActiveTab(tab.id);
                    setIsEditingDish(false);
                  }}
                  className={`inline-flex min-h-[38px] cursor-pointer items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'bg-white text-[#1A1918] shadow-xs'
                      : 'text-[#63615C] hover:text-[#1A1918]'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-4 pt-5 pb-[calc(1.5rem+env(safe-area-inset-bottom))] sm:px-6 sm:py-6">
          {/* TAB 1: DIRECT WHATSAPP NUMBER & UPI PAYMENTS */}
          {activeTab === 'payments' && (
            <form onSubmit={handleSavePayments} className="max-w-2xl space-y-6">
              <div>
                <h3 className="text-base font-semibold text-[#1A1918]">
                  Direct WhatsApp Order Number &amp; UPI QR
                </h3>
                <p className="text-xs text-[#63615C]">
                  When a customer clicks Place Order, WhatsApp opens directly to the number set below with all order details pre-filled.
                </p>
              </div>

              {/* Custom WhatsApp Number Box */}
              <div className="space-y-4 rounded-xl border border-[#E5E5E0] bg-[#F7F7F5] p-5">
                <div className="flex items-start gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#15803D] text-white">
                    <MessageCircle className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-[#1A1918]">
                      Order Receiving WhatsApp Number
                    </p>
                    <p className="mt-0.5 text-xs text-[#63615C]">
                      Active number:{' '}
                      <strong className="text-[#1A1918] tabular-nums">
                        +{sanitizePhoneDigits(config.whatsappNumber)}
                      </strong>{' '}
                      · Direct WhatsApp redirect (no API needed)
                    </p>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="admin-custom-whatsapp"
                    className="mb-1 block text-xs font-medium text-[#4A4844]"
                  >
                    Owner WhatsApp Number (with country code, e.g. 919602168264) *
                  </label>
                  <div className="flex flex-col gap-2.5 sm:flex-row">
                    <input
                      id="admin-custom-whatsapp"
                      type="tel"
                      inputMode="numeric"
                      value={configDraft.whatsappNumber}
                      onChange={(e) =>
                        setConfigDraft({ ...configDraft, whatsappNumber: e.target.value })
                      }
                      placeholder="919602168264"
                      className="flex-1 rounded-lg border border-[#D8D6CE] bg-white px-3.5 py-2.5 text-sm text-[#1A1918] tabular-nums focus:border-[#1A1918] focus:outline-none"
                    />
                    <a
                      href={testWhatsAppLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[42px] shrink-0 items-center justify-center gap-1.5 rounded-lg border border-[#15803D] bg-white px-4 py-2 text-xs font-semibold text-[#15803D] transition-colors hover:bg-[#15803D] hover:text-white whitespace-nowrap"
                    >
                      Test on WhatsApp
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </div>
                  <p className="mt-1.5 text-xs text-[#63615C] tabular-nums">
                    Redirect link:{' '}
                    <strong className="text-[#1A1918]">
                      wa.me/{previewWhatsAppNumber || '—'}
                    </strong>
                  </p>
                </div>
              </div>

              {/* Custom QR Upload & PhonePe Number Box */}
              <div className="space-y-5 rounded-xl border border-[#E5E5E0] bg-[#F7F7F5] p-5">
                <div className="flex items-start gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#1A1918] text-white">
                    <QrCode className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-[#1A1918]">
                      Online Payment — Custom QR Code &amp; PhonePe Number
                    </p>
                    <p className="mt-0.5 text-xs text-[#63615C]">
                      Upload your own PhonePe / GPay / Paytm / BharatPe QR photo and add your PhonePe number for customers at checkout.
                    </p>
                  </div>
                </div>

                {/* Custom QR Upload Area */}
                <div className="flex flex-col gap-4 rounded-xl border border-[#E5E5E0] bg-white p-4 sm:flex-row sm:items-center">
                  <div className="flex h-28 w-28 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-[#E5E5E0] bg-[#FAF9F6] p-1.5">
                    {configDraft.customQrDataUrl ? (
                      <img
                        src={configDraft.customQrDataUrl}
                        alt="Uploaded Custom Payment QR"
                        className="h-full w-full object-contain"
                      />
                    ) : configDraft.upiId.includes('@') ? (
                      <QRCodeSVG
                        value={previewUpiUri}
                        size={96}
                        level="M"
                        bgColor="#FFFFFF"
                        fgColor="#1A1918"
                      />
                    ) : (
                      <QrCode className="h-10 w-10 text-[#C5C3BA]" />
                    )}
                  </div>

                  <div className="flex-1 space-y-2.5">
                    <div>
                      <p className="text-xs font-semibold text-[#1A1918]">
                        {configDraft.customQrDataUrl
                          ? 'Custom QR Code Active'
                          : 'Auto-Generated UPI QR Active'}
                      </p>
                      <p className="mt-0.5 text-xs leading-relaxed text-[#63615C]">
                        {configDraft.customQrDataUrl
                          ? 'Customers will see your uploaded QR image in Online Payment. Remove it anytime to switch back to auto-generated UPI QR.'
                          : 'Upload your PhonePe / GPay / Paytm scanner image (PNG, JPG, WebP) so customers can scan your exact QR directly.'}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => customQrInputRef.current?.click()}
                        className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-lg bg-[#1A1918] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#B93815] whitespace-nowrap"
                      >
                        <Upload className="h-3.5 w-3.5" />
                        {configDraft.customQrDataUrl ? 'Change QR Image' : 'Upload Custom QR'}
                      </button>

                      {configDraft.customQrDataUrl && (
                        <button
                          type="button"
                          onClick={() =>
                            setConfigDraft((prev) => ({ ...prev, customQrDataUrl: '' }))
                          }
                          className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-lg border border-[#E5E5E0] bg-white px-3 py-2 text-xs font-medium text-[#B93815] hover:border-[#B93815] whitespace-nowrap"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Remove QR
                        </button>
                      )}

                      <input
                        ref={customQrInputRef}
                        type="file"
                        accept="image/*"
                        onChange={handleCustomQrUpload}
                        className="hidden"
                      />
                    </div>
                  </div>
                </div>

                {/* PhonePe Number Input */}
                <div>
                  <label
                    htmlFor="pay-phonepe-number"
                    className="mb-1 flex items-center gap-1.5 text-xs font-medium text-[#4A4844]"
                  >
                    <Smartphone className="h-3.5 w-3.5 text-[#5F259F]" />
                    PhonePe Number (10-digit mobile number for direct transfer)
                  </label>
                  <input
                    id="pay-phonepe-number"
                    type="tel"
                    inputMode="numeric"
                    value={configDraft.phonePeNumber}
                    onChange={(e) =>
                      setConfigDraft({ ...configDraft, phonePeNumber: e.target.value })
                    }
                    placeholder="9602168264"
                    className="w-full rounded-lg border border-[#D8D6CE] bg-white px-3.5 py-2.5 text-sm text-[#1A1918] tabular-nums focus:border-[#1A1918] focus:outline-none"
                  />
                  <p className="mt-1 text-xs text-[#63615C]">
                    Shown in Online Payment with a 1-tap Copy Number button. Leave empty to hide.
                  </p>
                </div>
              </div>

              {/* UPI ID & Delivery Settings */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="pay-upi-id"
                    className="mb-1 block text-xs font-medium text-[#4A4844]"
                  >
                    UPI ID (Optional if Custom QR is uploaded)
                  </label>
                  <input
                    id="pay-upi-id"
                    type="text"
                    value={configDraft.upiId}
                    onChange={(e) => setConfigDraft({ ...configDraft, upiId: e.target.value })}
                    placeholder="yourkitchen@ybl"
                    className="w-full rounded-lg border border-[#D8D6CE] px-3.5 py-2.5 text-sm text-[#1A1918] focus:border-[#1A1918] focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="pay-upi-name"
                    className="mb-1 block text-xs font-medium text-[#4A4844]"
                  >
                    Account / Payee Name
                  </label>
                  <input
                    id="pay-upi-name"
                    type="text"
                    value={configDraft.upiPayeeName}
                    onChange={(e) =>
                      setConfigDraft({ ...configDraft, upiPayeeName: e.target.value })
                    }
                    placeholder="Rasoi Ghar Kitchen"
                    className="w-full rounded-lg border border-[#D8D6CE] px-3.5 py-2.5 text-sm text-[#1A1918] focus:border-[#1A1918] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label
                    htmlFor="pay-delivery-fee"
                    className="mb-1 block text-xs font-medium text-[#4A4844]"
                  >
                    Delivery Fee (₹)
                  </label>
                  <input
                    id="pay-delivery-fee"
                    type="number"
                    min={0}
                    value={configDraft.deliveryFee}
                    onChange={(e) =>
                      setConfigDraft({
                        ...configDraft,
                        deliveryFee: Math.max(0, Number(e.target.value) || 0),
                      })
                    }
                    className="w-full rounded-lg border border-[#D8D6CE] px-3.5 py-2.5 text-sm text-[#1A1918] tabular-nums focus:border-[#1A1918] focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="pay-free-above"
                    className="mb-1 block text-xs font-medium text-[#4A4844]"
                  >
                    Free Delivery Above (₹)
                  </label>
                  <input
                    id="pay-free-above"
                    type="number"
                    min={0}
                    value={configDraft.freeDeliveryAbove}
                    onChange={(e) =>
                      setConfigDraft({
                        ...configDraft,
                        freeDeliveryAbove: Math.max(0, Number(e.target.value) || 0),
                      })
                    }
                    className="w-full rounded-lg border border-[#D8D6CE] px-3.5 py-2.5 text-sm text-[#1A1918] tabular-nums focus:border-[#1A1918] focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="pay-min-order"
                    className="mb-1 block text-xs font-medium text-[#4A4844]"
                  >
                    Min Order Amount (₹)
                  </label>
                  <input
                    id="pay-min-order"
                    type="number"
                    min={0}
                    value={configDraft.minOrderAmount}
                    onChange={(e) =>
                      setConfigDraft({
                        ...configDraft,
                        minOrderAmount: Math.max(0, Number(e.target.value) || 0),
                      })
                    }
                    placeholder="0 (No minimum)"
                    className="w-full rounded-lg border border-[#D8D6CE] px-3.5 py-2.5 text-sm text-[#1A1918] tabular-nums focus:border-[#1A1918] focus:outline-none"
                  />
                </div>
              </div>

              {paymentError && (
                <p className="text-xs font-medium text-[#B93815]">{paymentError}</p>
              )}
              {paymentMessage && (
                <p className="text-xs font-medium text-[#15803D]">{paymentMessage}</p>
              )}

              <button
                type="submit"
                className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-lg bg-[#1A1918] px-6 py-2.5 text-sm font-medium text-white hover:bg-[#B93815] whitespace-nowrap"
              >
                <Check className="h-4 w-4" />
                Save WhatsApp &amp; Payment Settings
              </button>
            </form>
          )}

          {/* TAB 2: MENU & PRICES */}
          {activeTab === 'menu' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-base font-semibold text-[#1A1918]">
                    Menu Items &amp; Pricing ({menuItems.length})
                  </h3>
                  <p className="text-xs text-[#63615C]">
                    Add new dishes, update prices, upload photos, or pause out-of-stock items.
                  </p>
                </div>

                <div className="flex items-center gap-2.5">
                  {!confirmResetMenu ? (
                    <button
                      type="button"
                      onClick={() => setConfirmResetMenu(true)}
                      className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-lg border border-[#E5E5E0] bg-white px-3.5 py-2 text-xs font-medium text-[#63615C] hover:border-[#1A1918] hover:text-[#1A1918] whitespace-nowrap"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Reset Default Menu
                    </button>
                  ) : (
                    <div className="flex items-center gap-2 rounded-lg border border-[#F5C2B4] bg-[#FFF7F5] px-3 py-1.5 text-xs">
                      <span className="text-[#9A2E10]">Restore default items?</span>
                      <button
                        type="button"
                        onClick={handleResetDefaultMenu}
                        className="cursor-pointer font-semibold text-[#B93815] underline"
                      >
                        Yes
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmResetMenu(false)}
                        className="cursor-pointer font-medium text-[#63615C]"
                      >
                        Cancel
                      </button>
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={openAddDish}
                    className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-lg bg-[#B93815] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#9A2E10] whitespace-nowrap"
                  >
                    <Plus className="h-4 w-4" />
                    Add Item
                  </button>
                </div>
              </div>

              {menuError && (
                <div className="rounded-lg border border-[#F5C2B4] bg-[#FFF7F5] px-4 py-2.5 text-xs font-medium text-[#B93815]">
                  {menuError}
                </div>
              )}

              {menuNotice && (
                <div className="rounded-lg border border-[#BBF7D0] bg-[#F0FDF4] px-4 py-2.5 text-xs font-medium text-[#166534]">
                  {menuNotice}
                </div>
              )}

              {/* Quick Admin Menu Search */}
              {!isEditingDish && menuItems.length > 0 && (
                <div className="relative max-w-sm">
                  <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#9A968E]" />
                  <input
                    type="search"
                    value={menuSearch}
                    onChange={(e) => setMenuSearch(e.target.value)}
                    placeholder="Filter menu items..."
                    aria-label="Filter menu items in admin"
                    className="min-h-[40px] w-full rounded-lg border border-[#D8D6CE] bg-white py-2 pr-9 pl-9 text-sm text-[#1A1918] placeholder:text-[#9A968E] focus:border-[#1A1918] focus:outline-none"
                  />
                  {menuSearch && (
                    <button
                      type="button"
                      onClick={() => setMenuSearch('')}
                      className="absolute top-1/2 right-2.5 flex h-6 w-6 -translate-y-1/2 cursor-pointer items-center justify-center rounded text-[#63615C] hover:text-[#1A1918]"
                      aria-label="Clear menu search"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              )}

              {/* Add / Edit Dish Form */}
              {isEditingDish && (
                <form
                  onSubmit={handleSaveDish}
                  className="space-y-4 rounded-xl border border-[#D8D6CE] bg-[#F7F7F5] p-5"
                >
                  <div className="flex items-center justify-between">
                    <h4 className="text-sm font-semibold text-[#1A1918]">
                      {dishDraft.id ? 'Edit Menu Item' : 'Add New Menu Item'}
                    </h4>
                    <button
                      type="button"
                      onClick={() => setIsEditingDish(false)}
                      className="cursor-pointer text-xs font-medium text-[#63615C] hover:text-[#1A1918]"
                    >
                      Cancel
                    </button>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <div className="sm:col-span-2">
                      <label
                        htmlFor="dish-name"
                        className="mb-1 block text-xs font-medium text-[#4A4844]"
                      >
                        Dish Name *
                      </label>
                      <input
                        id="dish-name"
                        type="text"
                        value={dishDraft.name}
                        onChange={(e) => setDishDraft({ ...dishDraft, name: e.target.value })}
                        placeholder="e.g. Shahi Paneer"
                        className="w-full rounded-lg border border-[#D8D6CE] bg-white px-3.5 py-2 text-sm text-[#1A1918] focus:border-[#1A1918] focus:outline-none"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="dish-category"
                        className="mb-1 block text-xs font-medium text-[#4A4844]"
                      >
                        Category
                      </label>
                      <select
                        id="dish-category"
                        value={dishDraft.category}
                        onChange={(e) =>
                          setDishDraft({
                            ...dishDraft,
                            category: e.target.value as DishCategory,
                          })
                        }
                        className="w-full rounded-lg border border-[#D8D6CE] bg-white px-3 py-2 text-sm text-[#1A1918] focus:border-[#1A1918] focus:outline-none"
                      >
                        <option value="thalis">Thalis &amp; Combos</option>
                        <option value="sabji">Sabji &amp; Dal</option>
                        <option value="roti">Roti &amp; Breads</option>
                        <option value="rice">Rice &amp; Sides</option>
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="dish-price"
                        className="mb-1 block text-xs font-medium text-[#4A4844]"
                      >
                        Price (₹) *
                      </label>
                      <input
                        id="dish-price"
                        type="number"
                        min={1}
                        value={dishDraft.price}
                        onChange={(e) => setDishDraft({ ...dishDraft, price: e.target.value })}
                        placeholder="160"
                        className="w-full rounded-lg border border-[#D8D6CE] bg-white px-3.5 py-2 text-sm text-[#1A1918] tabular-nums focus:border-[#1A1918] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <div>
                      <label
                        htmlFor="dish-portion"
                        className="mb-1 block text-xs font-medium text-[#4A4844]"
                      >
                        Portion / Serving
                      </label>
                      <input
                        id="dish-portion"
                        type="text"
                        value={dishDraft.portion}
                        onChange={(e) => setDishDraft({ ...dishDraft, portion: e.target.value })}
                        placeholder="300 ml · Serves 1–2"
                        className="w-full rounded-lg border border-[#D8D6CE] bg-white px-3.5 py-2 text-sm text-[#1A1918] focus:border-[#1A1918] focus:outline-none"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label
                        htmlFor="dish-desc"
                        className="mb-1 block text-xs font-medium text-[#4A4844]"
                      >
                        Short Description
                      </label>
                      <input
                        id="dish-desc"
                        type="text"
                        value={dishDraft.description}
                        onChange={(e) =>
                          setDishDraft({ ...dishDraft, description: e.target.value })
                        }
                        placeholder="Homestyle recipe cooked fresh per order"
                        className="w-full rounded-lg border border-[#D8D6CE] bg-white px-3.5 py-2 text-sm text-[#1A1918] focus:border-[#1A1918] focus:outline-none"
                      />
                    </div>
                  </div>

                  {/* Photo Picker & Custom Upload */}
                  <div>
                    <div className="mb-2 flex items-center justify-between">
                      <span className="text-xs font-medium text-[#4A4844]">
                        Dish Photo (Select preset or upload custom)
                      </span>
                      <button
                        type="button"
                        onClick={() => dishImageInputRef.current?.click()}
                        className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-[#B93815] hover:underline"
                      >
                        <ImagePlus className="h-3.5 w-3.5" />
                        Upload Photo
                      </button>
                      <input
                        ref={dishImageInputRef}
                        type="file"
                        accept="image/*"
                        onChange={handleDishImageUpload}
                        className="hidden"
                      />
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5">
                      {PRESET_DISH_IMAGES.map((preset) => {
                        const selected = dishDraft.image === preset.src;
                        return (
                          <button
                            key={preset.label}
                            type="button"
                            onClick={() => setDishDraft({ ...dishDraft, image: preset.src })}
                            className={`flex cursor-pointer items-center gap-2 rounded-lg border bg-white p-1.5 pr-3 text-xs transition-colors ${
                              selected
                                ? 'border-[#1A1918] font-semibold text-[#1A1918]'
                                : 'border-[#E5E5E0] text-[#63615C] hover:border-[#C5C3BA]'
                            }`}
                          >
                            <img
                              src={preset.src}
                              alt={preset.label}
                              className="h-8 w-10 rounded object-cover"
                            />
                            <span>{preset.label}</span>
                          </button>
                        );
                      })}

                      {dishDraft.image.startsWith('data:image/') && (
                        <div className="flex items-center gap-2 rounded-lg border border-[#1A1918] bg-white p-1.5 pr-3 text-xs font-semibold text-[#1A1918]">
                          <img
                            src={dishDraft.image}
                            alt="Custom dish preview"
                            className="h-8 w-10 rounded object-cover"
                          />
                          <span>Custom Photo</span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#E5E5E0] pt-4">
                    <div className="flex flex-wrap items-center gap-5 text-xs text-[#1A1918]">
                      <label className="flex cursor-pointer items-center gap-2">
                        <input
                          type="checkbox"
                          checked={dishDraft.popular}
                          onChange={(e) =>
                            setDishDraft({ ...dishDraft, popular: e.target.checked })
                          }
                          className="h-4 w-4 accent-[#B93815]"
                        />
                        Mark as Bestseller
                      </label>
                      <label className="flex cursor-pointer items-center gap-2">
                        <input
                          type="checkbox"
                          checked={dishDraft.available}
                          onChange={(e) =>
                            setDishDraft({ ...dishDraft, available: e.target.checked })
                          }
                          className="h-4 w-4 accent-[#15803D]"
                        />
                        Available for order
                      </label>
                    </div>

                    <button
                      type="submit"
                      className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-lg bg-[#1A1918] px-5 py-2 text-sm font-medium text-white hover:bg-[#B93815] whitespace-nowrap"
                    >
                      <Check className="h-4 w-4" />
                      {dishDraft.id ? 'Save Changes' : 'Add to Menu'}
                    </button>
                  </div>

                  {dishError && <p className="text-xs font-medium text-[#B93815]">{dishError}</p>}
                </form>
              )}

              {/* Existing Menu Items List */}
              <div className="divide-y divide-[#E5E5E0] rounded-xl border border-[#E5E5E0] bg-white">
                {menuItems.length === 0 ? (
                  <div className="p-8 text-center text-sm text-[#63615C]">
                    No items in your menu yet. Click Add Item to create your first dish.
                  </div>
                ) : filteredAdminMenu.length === 0 ? (
                  <div className="p-8 text-center text-sm text-[#63615C]">
                    No items matching &ldquo;{menuSearch}&rdquo;.
                  </div>
                ) : (
                  filteredAdminMenu.map((item) => {
                    const isAvailable = item.available !== false;
                    return (
                      <div
                        key={item.id}
                        className="flex flex-col justify-between gap-4 p-4 sm:flex-row sm:items-center"
                      >
                        <div className="flex min-w-0 items-center gap-3.5">
                          <img
                            src={item.image}
                            alt={item.name}
                            className={`h-14 w-18 shrink-0 rounded-lg border border-[#E5E5E0] object-cover ${
                              !isAvailable ? 'opacity-45 grayscale' : ''
                            }`}
                          />
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-[#1A1918]">
                              {item.name}
                            </p>
                            <p className="mt-0.5 text-xs text-[#63615C]">
                              {item.categoryLabel} · {item.portion}
                              {!isAvailable ? ' · Hidden from menu' : ''}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center justify-between gap-3 sm:justify-end">
                          <span className="text-sm font-semibold text-[#1A1918] tabular-nums">
                            {formatRupees(item.price)}
                          </span>

                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleToggleDishAvailability(item.id)}
                              className={`min-h-[34px] cursor-pointer rounded-md border px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                                isAvailable
                                  ? 'border-[#BBF7D0] bg-[#F0FDF4] text-[#166534] hover:bg-[#DCFCE7]'
                                  : 'border-[#E5E5E0] bg-[#F7F7F5] text-[#63615C] hover:text-[#1A1918]'
                              }`}
                            >
                              {isAvailable ? 'In Stock' : 'Paused'}
                            </button>

                            <button
                              type="button"
                              onClick={() => openEditDish(item)}
                              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-md border border-[#E5E5E0] text-[#4A4844] hover:border-[#1A1918] hover:text-[#1A1918]"
                              aria-label={`Edit ${item.name}`}
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>

                            <button
                              type="button"
                              onClick={() => handleDeleteDish(item.id)}
                              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-md border border-[#E5E5E0] text-[#63615C] hover:border-[#B93815] hover:text-[#B93815]"
                              aria-label={`Delete ${item.name}`}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {/* TAB 3: BRAND, LOGO & SOCIAL LINKS */}
          {activeTab === 'brand' && (
            <form onSubmit={handleSaveBrand} className="max-w-2xl space-y-5">
              <div>
                <h3 className="text-base font-semibold text-[#1A1918]">
                  Storefront Branding, Logo &amp; Social Icons
                </h3>
                <p className="text-xs text-[#63615C]">
                  Customize your cloud kitchen name, logo, homepage headline, timings, and footer social links.
                </p>
              </div>

              {/* Kitchen Accepting Orders Toggle */}
              <div className="space-y-3 rounded-xl border border-[#E5E5E0] bg-[#F7F7F5] p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-[#1A1918]">Kitchen Order Status</p>
                    <p className="mt-0.5 text-xs text-[#63615C]">
                      Pause incoming orders anytime when your kitchen is closed or sold out.
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={configDraft.isAcceptingOrders}
                    onClick={() =>
                      setConfigDraft((prev) => ({
                        ...prev,
                        isAcceptingOrders: !prev.isAcceptingOrders,
                      }))
                    }
                    className={`inline-flex min-h-[38px] cursor-pointer items-center gap-2 rounded-lg border px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                      configDraft.isAcceptingOrders
                        ? 'border-[#BBF7D0] bg-[#F0FDF4] text-[#166534]'
                        : 'border-[#F5C2B4] bg-[#FFF7F5] text-[#B93815]'
                    }`}
                  >
                    <span
                      className={`h-2 w-2 rounded-full ${
                        configDraft.isAcceptingOrders ? 'bg-[#15803D]' : 'bg-[#B93815]'
                      }`}
                    />
                    {configDraft.isAcceptingOrders ? 'Open · Accepting Orders' : 'Closed · Paused'}
                  </button>
                </div>

                {!configDraft.isAcceptingOrders && (
                  <div>
                    <label
                      htmlFor="brand-closed-notice"
                      className="mb-1 block text-xs font-medium text-[#4A4844]"
                    >
                      Closed Message Shown to Customers
                    </label>
                    <input
                      id="brand-closed-notice"
                      type="text"
                      value={configDraft.closedNotice}
                      onChange={(e) =>
                        setConfigDraft({ ...configDraft, closedNotice: e.target.value })
                      }
                      placeholder="Kitchen is currently closed for orders."
                      className="w-full rounded-lg border border-[#D8D6CE] bg-white px-3.5 py-2 text-sm text-[#1A1918] focus:border-[#1A1918] focus:outline-none"
                    />
                  </div>
                )}
              </div>

              {/* Logo & Custom Hero Photo Uploads */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="flex items-center gap-4 rounded-xl border border-[#E5E5E0] bg-[#F7F7F5] p-4">
                  <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#E5E5E0] bg-white">
                    {configDraft.logoDataUrl ? (
                      <img
                        src={configDraft.logoDataUrl}
                        alt="Kitchen logo preview"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <span className="font-display text-lg font-semibold text-[#9A968E]">
                        {(configDraft.kitchenName || 'R').slice(0, 2).toUpperCase()}
                      </span>
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-[#1A1918]">Kitchen Logo</p>
                    <p className="mt-0.5 text-xs text-[#63615C]">
                      Shown beside your kitchen name.
                    </p>
                    <div className="mt-2.5 flex flex-wrap items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => logoInputRef.current?.click()}
                        className="inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-lg border border-[#1A1918] bg-white px-3 py-1.5 text-xs font-medium text-[#1A1918] hover:bg-[#1A1918] hover:text-white whitespace-nowrap"
                      >
                        <ImagePlus className="h-3.5 w-3.5" />
                        {configDraft.logoDataUrl ? 'Change' : 'Upload'}
                      </button>
                      {configDraft.logoDataUrl && (
                        <button
                          type="button"
                          onClick={() => setConfigDraft({ ...configDraft, logoDataUrl: '' })}
                          className="cursor-pointer text-xs font-medium text-[#B93815] hover:underline"
                        >
                          Remove
                        </button>
                      )}
                      <input
                        ref={logoInputRef}
                        type="file"
                        accept="image/*"
                        onChange={handleLogoUpload}
                        className="hidden"
                      />
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-4 rounded-xl border border-[#E5E5E0] bg-[#F7F7F5] p-4">
                  <div className="flex h-16 w-20 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#E5E5E0] bg-white">
                    <img
                      src={configDraft.heroImageDataUrl || IMAGES.thali}
                      alt="Hero banner preview"
                      className="h-full w-full object-cover"
                    />
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-[#1A1918]">Homepage Photo</p>
                    <p className="mt-0.5 text-xs text-[#63615C]">
                      Main kitchen hero photo.
                    </p>
                    <div className="mt-2.5 flex flex-wrap items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => heroImageInputRef.current?.click()}
                        className="inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-lg border border-[#1A1918] bg-white px-3 py-1.5 text-xs font-medium text-[#1A1918] hover:bg-[#1A1918] hover:text-white whitespace-nowrap"
                      >
                        <ImagePlus className="h-3.5 w-3.5" />
                        {configDraft.heroImageDataUrl ? 'Change' : 'Upload'}
                      </button>
                      {configDraft.heroImageDataUrl && (
                        <button
                          type="button"
                          onClick={() => setConfigDraft({ ...configDraft, heroImageDataUrl: '' })}
                          className="cursor-pointer text-xs font-medium text-[#B93815] hover:underline"
                        >
                          Default
                        </button>
                      )}
                      <input
                        ref={heroImageInputRef}
                        type="file"
                        accept="image/*"
                        onChange={handleHeroImageUpload}
                        className="hidden"
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="brand-name"
                    className="mb-1 block text-xs font-medium text-[#4A4844]"
                  >
                    Kitchen / Brand Name
                  </label>
                  <input
                    id="brand-name"
                    type="text"
                    value={configDraft.kitchenName}
                    onChange={(e) =>
                      setConfigDraft({ ...configDraft, kitchenName: e.target.value })
                    }
                    className="w-full rounded-lg border border-[#D8D6CE] px-3.5 py-2.5 text-sm text-[#1A1918] focus:border-[#1A1918] focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="brand-tagline"
                    className="mb-1 block text-xs font-medium text-[#4A4844]"
                  >
                    Top Eyebrow Label
                  </label>
                  <input
                    id="brand-tagline"
                    type="text"
                    value={configDraft.heroTagline}
                    onChange={(e) =>
                      setConfigDraft({ ...configDraft, heroTagline: e.target.value })
                    }
                    className="w-full rounded-lg border border-[#D8D6CE] px-3.5 py-2.5 text-sm text-[#1A1918] focus:border-[#1A1918] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="brand-hero-title"
                  className="mb-1 block text-xs font-medium text-[#4A4844]"
                >
                  Homepage Headline
                </label>
                <input
                  id="brand-hero-title"
                  type="text"
                  value={configDraft.heroTitle}
                  onChange={(e) =>
                    setConfigDraft({ ...configDraft, heroTitle: e.target.value })
                  }
                  className="w-full rounded-lg border border-[#D8D6CE] px-3.5 py-2.5 text-sm text-[#1A1918] focus:border-[#1A1918] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="brand-hero-sub"
                  className="mb-1 block text-xs font-medium text-[#4A4844]"
                >
                  Homepage Description
                </label>
                <textarea
                  id="brand-hero-sub"
                  rows={3}
                  value={configDraft.heroSubtitle}
                  onChange={(e) =>
                    setConfigDraft({ ...configDraft, heroSubtitle: e.target.value })
                  }
                  className="w-full resize-none rounded-lg border border-[#D8D6CE] px-3.5 py-2.5 text-sm text-[#1A1918] focus:border-[#1A1918] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="brand-hours"
                    className="mb-1 block text-xs font-medium text-[#4A4844]"
                  >
                    Opening Hours
                  </label>
                  <input
                    id="brand-hours"
                    type="text"
                    value={configDraft.openHours}
                    onChange={(e) =>
                      setConfigDraft({ ...configDraft, openHours: e.target.value })
                    }
                    placeholder="11:00 AM – 10:30 PM"
                    className="w-full rounded-lg border border-[#D8D6CE] px-3.5 py-2.5 text-sm text-[#1A1918] focus:border-[#1A1918] focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="brand-area"
                    className="mb-1 block text-xs font-medium text-[#4A4844]"
                  >
                    Service Area Note
                  </label>
                  <input
                    id="brand-area"
                    type="text"
                    value={configDraft.serviceArea}
                    onChange={(e) =>
                      setConfigDraft({ ...configDraft, serviceArea: e.target.value })
                    }
                    placeholder="Local Delivery within 5 km"
                    className="w-full rounded-lg border border-[#D8D6CE] px-3.5 py-2.5 text-sm text-[#1A1918] focus:border-[#1A1918] focus:outline-none"
                  />
                </div>
              </div>

              {/* Custom Footer Social Media Links */}
              <div className="space-y-3 border-t border-[#E5E5E0] pt-5">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h4 className="text-sm font-semibold text-[#1A1918]">
                      Footer Social Media Links
                    </h4>
                    <p className="text-xs text-[#63615C]">
                      Add or edit custom social media icons shown at the bottom of your website.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleAddSocialLink}
                    className="inline-flex min-h-[36px] shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-[#1A1918] bg-white px-3 py-1.5 text-xs font-medium text-[#1A1918] hover:bg-[#1A1918] hover:text-white whitespace-nowrap"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add Link
                  </button>
                </div>

                {configDraft.socialLinks.length === 0 ? (
                  <p className="rounded-lg border border-[#E5E5E0] bg-[#F7F7F5] px-4 py-3 text-xs text-[#63615C]">
                    No social links added. Click Add Link to show social icons in the footer.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {configDraft.socialLinks.map((link) => (
                      <div
                        key={link.id}
                        className="flex flex-col gap-2.5 rounded-xl border border-[#E5E5E0] bg-[#F7F7F5] p-3 sm:flex-row sm:items-center"
                      >
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#E5E5E0] bg-white text-[#1A1918]">
                            <SocialIcon platform={link.platform} className="h-4 w-4" />
                          </span>
                          <select
                            aria-label="Social platform"
                            value={link.platform}
                            onChange={(e) => {
                              const nextPlatform = e.target.value as SocialPlatform;
                              const platformNameMap: Record<SocialPlatform, string> = {
                                instagram: 'Instagram',
                                facebook: 'Facebook',
                                youtube: 'YouTube',
                                twitter: 'X (Twitter)',
                                whatsapp: 'WhatsApp',
                                website: 'Website',
                              };
                              handleUpdateSocialLink(link.id, {
                                platform: nextPlatform,
                                label: platformNameMap[nextPlatform],
                              });
                            }}
                            className="h-9 rounded-lg border border-[#D8D6CE] bg-white px-2.5 text-xs font-medium text-[#1A1918] focus:border-[#1A1918] focus:outline-none"
                          >
                            <option value="instagram">Instagram</option>
                            <option value="facebook">Facebook</option>
                            <option value="youtube">YouTube</option>
                            <option value="twitter">X / Twitter</option>
                            <option value="whatsapp">WhatsApp</option>
                            <option value="website">Custom Link</option>
                          </select>
                        </div>

                        <input
                          type="text"
                          aria-label="Social link label"
                          value={link.label}
                          onChange={(e) =>
                            handleUpdateSocialLink(link.id, { label: e.target.value })
                          }
                          placeholder="Label (e.g. Instagram)"
                          className="h-9 w-full rounded-lg border border-[#D8D6CE] bg-white px-3 text-xs text-[#1A1918] sm:w-32 focus:border-[#1A1918] focus:outline-none"
                        />

                        <input
                          type="text"
                          inputMode="url"
                          aria-label="Social profile URL"
                          value={link.url}
                          onChange={(e) =>
                            handleUpdateSocialLink(link.id, { url: e.target.value })
                          }
                          placeholder="instagram.com/yourkitchen"
                          className="h-9 flex-1 rounded-lg border border-[#D8D6CE] bg-white px-3 text-xs text-[#1A1918] focus:border-[#1A1918] focus:outline-none"
                        />

                        <button
                          type="button"
                          onClick={() => handleRemoveSocialLink(link.id)}
                          className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-[#E5E5E0] bg-white text-[#63615C] hover:border-[#B93815] hover:text-[#B93815]"
                          aria-label={`Remove ${link.label}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {brandError && <p className="text-xs font-medium text-[#B93815]">{brandError}</p>}
              {brandMessage && (
                <p className="text-xs font-medium text-[#15803D]">{brandMessage}</p>
              )}

              <button
                type="submit"
                className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-lg bg-[#1A1918] px-6 py-2.5 text-sm font-medium text-white hover:bg-[#B93815] whitespace-nowrap"
              >
                <Check className="h-4 w-4" />
                Save Brand, Logo &amp; Socials
              </button>
            </form>
          )}

          {/* TAB 4: ADMIN USERNAME & PASSWORD */}
          {activeTab === 'account' && (
            <form onSubmit={handleSaveCredentials} className="max-w-md space-y-4">
              <div>
                <h3 className="text-base font-semibold text-[#1A1918]">
                  Change Admin Username &amp; Password
                </h3>
                <p className="text-xs text-[#63615C]">
                  Update your admin username and password anytime to keep your store panel private.
                </p>
              </div>

              <div>
                <label
                  htmlFor="cred-current-pass"
                  className="mb-1 block text-xs font-medium text-[#4A4844]"
                >
                  Current Password *
                </label>
                <input
                  id="cred-current-pass"
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="Enter current password"
                  className="w-full rounded-lg border border-[#D8D6CE] px-3.5 py-2.5 text-sm text-[#1A1918] focus:border-[#1A1918] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="cred-new-user"
                  className="mb-1 block text-xs font-medium text-[#4A4844]"
                >
                  New Username *
                </label>
                <input
                  id="cred-new-user"
                  type="text"
                  value={newUsername}
                  onChange={(e) => setNewUsername(e.target.value)}
                  placeholder="Choose custom username"
                  className="w-full rounded-lg border border-[#D8D6CE] px-3.5 py-2.5 text-sm text-[#1A1918] focus:border-[#1A1918] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="cred-new-pass"
                  className="mb-1 block text-xs font-medium text-[#4A4844]"
                >
                  New Password *
                </label>
                <input
                  id="cred-new-pass"
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Minimum 4 characters"
                  className="w-full rounded-lg border border-[#D8D6CE] px-3.5 py-2.5 text-sm text-[#1A1918] focus:border-[#1A1918] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="cred-confirm-pass"
                  className="mb-1 block text-xs font-medium text-[#4A4844]"
                >
                  Confirm New Password *
                </label>
                <input
                  id="cred-confirm-pass"
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter new password"
                  className="w-full rounded-lg border border-[#D8D6CE] px-3.5 py-2.5 text-sm text-[#1A1918] focus:border-[#1A1918] focus:outline-none"
                />
              </div>

              {credsError && <p className="text-xs font-medium text-[#B93815]">{credsError}</p>}
              {credsNotice && (
                <p className="text-xs font-medium text-[#15803D]">{credsNotice}</p>
              )}

              <button
                type="submit"
                className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-lg bg-[#1A1918] px-6 py-2.5 text-sm font-medium text-white hover:bg-[#B93815] whitespace-nowrap"
              >
                <Check className="h-4 w-4" />
                Update Credentials
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
