import { useEffect, useMemo, useState } from 'react';
import { AlertCircle, ArrowRight, Search, ShoppingBag, X } from 'lucide-react';
import {
  CATEGORIES,
  IMAGES,
  loadAdminCredentials,
  loadCartQuantities,
  loadKitchenConfig,
  loadMenuItems,
  saveAdminCredentials,
  saveCartQuantities,
  saveKitchenConfig,
  saveMenuItems,
  type AdminCredentials,
  type KitchenConfig,
  type MenuCategory,
  type MenuItem,
} from './data/menu';
import { formatRupees, type CartEntry } from './utils/whatsapp';
import { DishImage } from './components/DishImage';
import { MenuCard } from './components/MenuCard';
import { CheckoutDrawer } from './components/CheckoutDrawer';
import { AdminPanelModal } from './components/AdminPanelModal';
import { SocialIcon, normalizeSafeUrl } from './components/SocialIcon';
import { PWAInstallButton } from './components/PWAInstallButton';
import { MobileBottomNav, type MobileNavTab } from './components/MobileBottomNav';
import { OfflineIndicator } from './components/OfflineIndicator';

export default function App() {
  const [kitchenConfig, setKitchenConfig] = useState<KitchenConfig>(() =>
    loadKitchenConfig(),
  );
  const [menuItems, setMenuItems] = useState<MenuItem[]>(() => loadMenuItems());
  const [adminCredentials, setAdminCredentials] = useState<AdminCredentials>(() =>
    loadAdminCredentials(),
  );
  const [activeCategory, setActiveCategory] = useState<MenuCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [cartQuantities, setCartQuantities] = useState<Record<string, number>>(() =>
    loadCartQuantities(),
  );
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [isAdminOpen, setIsAdminOpen] = useState(false);
  const [mobileTab, setMobileTab] = useState<MobileNavTab>('home');

  useEffect(() => {
    document.title = `${kitchenConfig.kitchenName} — Homestyle Roti & Sabji Cloud Kitchen`;
  }, [kitchenConfig.kitchenName]);

  useEffect(() => {
    saveCartQuantities(cartQuantities);
  }, [cartQuantities]);

  const availableItems = useMemo(
    () => menuItems.filter((item) => item.available !== false),
    [menuItems],
  );

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return availableItems.filter((item) => {
      const matchesCategory = activeCategory === 'all' || item.category === activeCategory;
      const matchesQuery =
        q.length === 0 ||
        item.name.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.categoryLabel.toLowerCase().includes(q);
      return matchesCategory && matchesQuery;
    });
  }, [availableItems, activeCategory, searchQuery]);

  const cartEntries: CartEntry[] = useMemo(() => {
    return availableItems
      .filter((item) => (cartQuantities[item.id] ?? 0) > 0)
      .map((item) => ({
        item,
        quantity: cartQuantities[item.id],
      }));
  }, [availableItems, cartQuantities]);

  const cartCount = useMemo(
    () => cartEntries.reduce((sum, entry) => sum + entry.quantity, 0),
    [cartEntries],
  );

  const cartSubtotal = useMemo(
    () => cartEntries.reduce((sum, entry) => sum + entry.item.price * entry.quantity, 0),
    [cartEntries],
  );

  const handleAddItem = (item: MenuItem) => {
    setCartQuantities((prev) => ({
      ...prev,
      [item.id]: (prev[item.id] ?? 0) + 1,
    }));
  };

  const handleIncrement = (itemId: string) => {
    setCartQuantities((prev) => ({
      ...prev,
      [itemId]: (prev[itemId] ?? 0) + 1,
    }));
  };

  const handleDecrement = (itemId: string) => {
    setCartQuantities((prev) => {
      const current = prev[itemId] ?? 0;
      if (current <= 1) {
        const next = { ...prev };
        delete next[itemId];
        return next;
      }
      return { ...prev, [itemId]: current - 1 };
    });
  };

  const handleClearCart = () => {
    setCartQuantities({});
  };

  const handleSaveKitchenConfig = (next: KitchenConfig): boolean => {
    const saved = saveKitchenConfig(next);
    if (saved) {
      setKitchenConfig(next);
    }
    return saved;
  };

  const handleSaveMenuItems = (next: MenuItem[]): boolean => {
    const saved = saveMenuItems(next);
    if (!saved) return false;
    setMenuItems(next);
    // Clean up cart entries for removed or paused dishes
    const availableIds = new Set(
      next.filter((item) => item.available !== false).map((item) => item.id),
    );
    setCartQuantities((prev) => {
      const cleaned: Record<string, number> = {};
      Object.entries(prev).forEach(([id, qty]) => {
        if (availableIds.has(id) && qty > 0) {
          cleaned[id] = qty;
        }
      });
      return cleaned;
    });
    return true;
  };

  const handleSaveAdminCredentials = (next: AdminCredentials): boolean => {
    const saved = saveAdminCredentials(next);
    if (saved) {
      setAdminCredentials(next);
    }
    return saved;
  };

  const scrollToMenuWithCategory = (category: MenuCategory) => {
    setActiveCategory(category);
    setMobileTab('menu');
    const el = document.getElementById('menu');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const scrollToTop = () => {
    setMobileTab('home');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-white text-[#1A1918]">
      {/* Top Bar — Strict 3-zone single-row contract */}
      <header className="sticky top-0 z-40 border-b border-[#E5E5E0] bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 px-4 sm:gap-6 sm:px-6 md:h-16 lg:gap-8 lg:px-8">
          {/* Zone 1: Single-line Brand Wordmark (with optional owner logo) */}
          <a
            href="#top"
            className="flex min-w-0 items-center gap-2.5 font-display text-lg font-semibold tracking-tight text-[#1A1918] sm:text-xl"
          >
            {kitchenConfig.logoDataUrl && (
              <img
                src={kitchenConfig.logoDataUrl}
                alt={`${kitchenConfig.kitchenName} logo`}
                className="h-8 w-8 shrink-0 rounded-md object-cover"
              />
            )}
            <span className="truncate">{kitchenConfig.kitchenName}</span>
          </a>

          {/* Zone 2: 4 concise single-line text nav links */}
          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-7 text-sm font-medium text-[#63615C] md:flex"
          >
            <a
              href="#menu"
              onClick={() => setActiveCategory('all')}
              className="transition-colors hover:text-[#1A1918] hover:underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              Menu
            </a>
            <a
              href="#menu"
              onClick={() => setActiveCategory('thalis')}
              className="transition-colors hover:text-[#1A1918] hover:underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              Thalis
            </a>
            <a
              href="#how-it-works"
              className="transition-colors hover:text-[#1A1918] hover:underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              How It Works
            </a>
            <button
              type="button"
              onClick={() => setIsAdminOpen(true)}
              className="cursor-pointer transition-colors hover:text-[#1A1918] hover:underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              Admin
            </button>
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => setIsCheckoutOpen(true)}
              className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-lg bg-[#1A1918] px-3.5 py-2 text-sm font-medium text-white transition-colors hover:bg-[#B93815] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B93815] sm:px-4 whitespace-nowrap shrink-0 tabular-nums"
              aria-label="Open order bag"
            >
              <ShoppingBag className="h-4 w-4" />
              {cartCount > 0 ? (
                <span>
                  <span className="hidden sm:inline">Bag · </span>
                  {formatRupees(cartSubtotal)} ({cartCount})
                </span>
              ) : (
                <span>Bag</span>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Kitchen Closed Banner (shown only when owner pauses ordering in Admin Panel) */}
      {!kitchenConfig.isAcceptingOrders && (
        <div
          role="status"
          className="border-b border-[#F5C2B4] bg-[#FFF7F5] px-4 py-2.5 text-center text-xs font-medium text-[#9A2E10]"
        >
          <span className="inline-flex items-center justify-center gap-1.5">
            <AlertCircle className="h-3.5 w-3.5 shrink-0 text-[#B93815]" />
            <span>{kitchenConfig.closedNotice}</span>
          </span>
        </div>
      )}

      <main id="top">
        {/* Section 1: Editorial 2-Column Split Hero */}
        <section className="mx-auto max-w-6xl px-4 pt-8 pb-12 sm:px-6 lg:px-8 lg:pt-14 lg:pb-16">
          <div className="grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12 lg:gap-12">
            <div className="flex flex-col justify-center lg:col-span-6">
              <p className="text-sm font-medium text-[#B93815]">
                {kitchenConfig.heroTagline}
              </p>

              <h1
                className="mt-3 font-display font-semibold tracking-tight text-[#1A1918]"
                style={{
                  fontSize: 'clamp(2.1rem, 3.8vw, 3.45rem)',
                  lineHeight: 1.08,
                  textWrap: 'balance',
                }}
              >
                {kitchenConfig.heroTitle}
              </h1>

              <p className="mt-5 max-w-lg text-base leading-relaxed text-[#63615C]">
                {kitchenConfig.heroSubtitle}
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3.5">
                <a
                  href="#menu"
                  onClick={() => setMobileTab('menu')}
                  className="inline-flex min-h-[46px] items-center gap-2 rounded-lg bg-[#B93815] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#9A2E10] whitespace-nowrap shrink-0"
                >
                  Order From Menu
                  <ArrowRight className="h-4 w-4" />
                </a>

                <PWAInstallButton kitchenName={kitchenConfig.kitchenName} variant="hero" />
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#63615C]">
                <span>Open daily {kitchenConfig.openHours}</span>
                {kitchenConfig.freeDeliveryAbove > 0 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>
                      Free delivery above {formatRupees(kitchenConfig.freeDeliveryAbove)}
                    </span>
                  </>
                )}
                {kitchenConfig.minOrderAmount > 0 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>Min order {formatRupees(kitchenConfig.minOrderAmount)}</span>
                  </>
                )}
                <span aria-hidden="true">·</span>
                <span>{kitchenConfig.serviceArea}</span>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="h-full overflow-hidden rounded-2xl border border-[#E5E5E0] bg-[#F7F7F5]">
                <DishImage
                  src={kitchenConfig.heroImageDataUrl || IMAGES.thali}
                  alt={`${kitchenConfig.kitchenName} freshly prepared vegetarian homestyle meal`}
                  aspectClassName="aspect-[4/3] lg:aspect-auto lg:h-full"
                />
              </div>
            </div>
          </div>

          {/* Full-width 4-column kitchen promises strip below hero split */}
          <div className="mt-12 grid grid-cols-2 gap-6 border-y border-[#E5E5E0] py-6 md:grid-cols-4">
            <div>
              <p className="text-sm font-semibold text-[#1A1918]">Direct Kitchen Prices</p>
              <p className="mt-1 text-xs leading-relaxed text-[#63615C]">
                Zero aggregator commission or inflated menu rates.
              </p>
            </div>
            <div>
              <p className="text-sm font-semibold text-[#1A1918]">Freshly Made Per Order</p>
              <p className="mt-1 text-xs leading-relaxed text-[#63615C]">
                100% chakki atta phulkas cooked right before dispatch.
              </p>
            </div>
            <div>
              <p className="text-sm font-semibold text-[#1A1918]">Online QR &amp; PhonePe</p>
              <p className="mt-1 text-xs leading-relaxed text-[#63615C]">
                Pay securely via QR code, PhonePe number, or any UPI app.
              </p>
            </div>
            <div>
              <p className="text-sm font-semibold text-[#1A1918]">WhatsApp Confirmation</p>
              <p className="mt-1 text-xs leading-relaxed text-[#63615C]">
                Enter UTR and share your payment screenshot on WhatsApp to confirm.
              </p>
            </div>
          </div>
        </section>

        {/* Section 2: Interactive Menu Catalog */}
        <section id="menu" className="scroll-mt-20 mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
          <div className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
            <div>
              <h2 className="font-display text-3xl font-semibold tracking-tight text-[#1A1918]">
                Today&apos;s Kitchen Menu
              </h2>
              <p className="mt-1.5 text-sm text-[#63615C]">
                Select items, pay online via QR or PhonePe, and share screenshot on WhatsApp.
              </p>
            </div>

            {/* Clean Search Input */}
            <div className="relative w-full md:w-72">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#9A968E]" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search roti, paneer, dal..."
                aria-label="Search menu dishes"
                className="min-h-[42px] w-full rounded-lg border border-[#D8D6CE] bg-white py-2 pr-9 pl-10 text-sm text-[#1A1918] placeholder:text-[#9A968E] focus:border-[#1A1918] focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute top-1/2 right-2.5 flex h-6 w-6 -translate-y-1/2 cursor-pointer items-center justify-center rounded text-[#63615C] hover:text-[#1A1918]"
                  aria-label="Clear search"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Interactive Category Filter Control */}
          <div className="mt-6 flex items-center gap-2 overflow-x-auto pb-1">
            <div
              className="inline-flex items-center gap-1 rounded-lg bg-[#F7F7F5] p-1"
              role="tablist"
              aria-label="Menu categories"
            >
              {CATEGORIES.map((category) => {
                const isActive = activeCategory === category.id;
                return (
                  <button
                    key={category.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setActiveCategory(category.id)}
                    className={`min-h-[38px] cursor-pointer rounded-md px-3.5 py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                      isActive
                        ? 'bg-white text-[#1A1918] shadow-xs'
                        : 'text-[#63615C] hover:text-[#1A1918]'
                    }`}
                  >
                    {category.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3-Column Uniform Product Grid */}
          {filteredItems.length === 0 ? (
            <div className="mt-10 rounded-xl border border-[#E5E5E0] bg-[#F7F7F5] px-6 py-12 text-center">
              <p className="text-base font-medium text-[#1A1918]">
                {searchQuery
                  ? `No dishes found matching "${searchQuery}"`
                  : 'No dishes currently available in this category.'}
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setActiveCategory('all');
                }}
                className="mt-4 inline-flex min-h-[40px] cursor-pointer items-center rounded-lg border border-[#1A1918] bg-white px-4 py-2 text-sm font-medium text-[#1A1918] hover:bg-[#1A1918] hover:text-white whitespace-nowrap"
              >
                Show Full Menu
              </button>
            </div>
          ) : (
            <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {filteredItems.map((item) => (
                <MenuCard
                  key={item.id}
                  item={item}
                  quantity={cartQuantities[item.id] ?? 0}
                  onAdd={handleAddItem}
                  onIncrement={handleIncrement}
                  onDecrement={handleDecrement}
                />
              ))}
            </div>
          )}
        </section>

        {/* Section 3: How Direct WhatsApp Ordering Works */}
        <section
          id="how-it-works"
          className="scroll-mt-20 border-t border-[#E5E5E0] bg-[#F7F7F5] py-14 lg:py-20"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
              <div>
                <h2 className="font-display text-3xl font-semibold tracking-tight text-[#1A1918]">
                  Simple 3-step direct order
                </h2>
                <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-[#63615C]">
                  Built so regular customers can order everyday roti and sabji in seconds — only name, phone number, and online payment needed.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsAdminOpen(true)}
                className="inline-flex min-h-[40px] cursor-pointer items-center self-start rounded-lg border border-[#D8D6CE] bg-white px-4 py-2 text-sm font-medium text-[#1A1918] transition-colors hover:border-[#1A1918] md:self-auto whitespace-nowrap shrink-0"
              >
                Owner Admin Panel
              </button>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
              <div className="rounded-xl border border-[#E5E5E0] bg-white p-6">
                <p className="text-xs font-semibold text-[#B93815] tabular-nums">01.</p>
                <h3 className="mt-2 text-base font-semibold text-[#1A1918]">
                  Pick roti, sabji &amp; quantity
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#63615C]">
                  Browse direct-kitchen prices, add your dishes to the bag, and enter your name and phone number.
                </p>
              </div>

              <div className="rounded-xl border border-[#E5E5E0] bg-white p-6">
                <p className="text-xs font-semibold text-[#B93815] tabular-nums">02.</p>
                <h3 className="mt-2 text-base font-semibold text-[#1A1918]">
                  Pay online &amp; enter UTR
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#63615C]">
                  Pay using our QR code or PhonePe number, tick payment completed, and enter your UTR reference number.
                </p>
              </div>

              <div className="rounded-xl border border-[#E5E5E0] bg-white p-6">
                <p className="text-xs font-semibold text-[#B93815] tabular-nums">03.</p>
                <h3 className="mt-2 text-base font-semibold text-[#1A1918]">
                  Send screenshot on WhatsApp
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#63615C]">
                  Tap Place Order on WhatsApp and share your payment screenshot in chat to confirm your order.
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Quiet Minimal Footer with Custom Social Media Link Icons */}
      <footer
        className={`border-t border-[#E5E5E0] bg-white md:pb-0 ${
          cartCount > 0 ? 'pb-36' : 'pb-20'
        }`}
      >
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 px-4 py-10 sm:px-6 md:flex-row md:items-center lg:px-8">
          <div>
            <p className="font-display text-lg font-semibold text-[#1A1918]">
              {kitchenConfig.kitchenName}
            </p>
            <p className="mt-1 text-xs text-[#63615C]">
              {kitchenConfig.openHours} · {kitchenConfig.serviceArea}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-6">
            {kitchenConfig.socialLinks.length > 0 && (
              <div className="flex items-center gap-2" aria-label="Social media links">
                {kitchenConfig.socialLinks.map((social) => {
                  const safeHref = normalizeSafeUrl(social.url);
                  if (!safeHref) return null;
                  return (
                    <a
                      key={social.id}
                      href={safeHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={social.label}
                      title={social.label}
                      className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#E5E5E0] bg-white text-[#4A4844] transition-colors duration-150 hover:border-[#1A1918] hover:text-[#B93815] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B93815]"
                    >
                      <SocialIcon platform={social.platform} className="h-4 w-4" />
                    </a>
                  );
                })}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-6 text-sm text-[#63615C]">
              <a href="#menu" className="hover:text-[#1A1918] whitespace-nowrap">
                Menu
              </a>
              <a href="#how-it-works" className="hover:text-[#1A1918] whitespace-nowrap">
                How It Works
              </a>
              <PWAInstallButton kitchenName={kitchenConfig.kitchenName} variant="footer" />
              <button
                type="button"
                onClick={() => setIsAdminOpen(true)}
                className="cursor-pointer font-medium text-[#1A1918] hover:text-[#B93815] whitespace-nowrap"
              >
                Admin Panel
              </button>
            </div>
          </div>
        </div>
      </footer>

      {/* Compact Floating Cart Bar on Mobile when items are in Bag */}
      {cartCount > 0 && !isCheckoutOpen && !isAdminOpen && (
        <div className="fixed inset-x-4 bottom-[calc(4.25rem+env(safe-area-inset-bottom))] z-30 md:hidden">
          <button
            type="button"
            onClick={() => {
              setMobileTab('bag');
              setIsCheckoutOpen(true);
            }}
            className="flex min-h-[48px] w-full cursor-pointer items-center justify-between gap-3 rounded-xl bg-[#1A1918] px-4 py-3 text-sm font-semibold text-white shadow-lg transition-colors active:bg-[#B93815]"
          >
            <span className="flex items-center gap-2 tabular-nums">
              <ShoppingBag className="h-4 w-4 text-[#F5C2B4]" />
              {cartCount} {cartCount === 1 ? 'item' : 'items'} · {formatRupees(cartSubtotal)}
            </span>
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-white">
              Checkout
              <ArrowRight className="h-3.5 w-3.5" />
            </span>
          </button>
        </div>
      )}

      {/* Android-style Mobile Bottom Navigation Bar */}
      <MobileBottomNav
        activeTab={isCheckoutOpen ? 'bag' : isAdminOpen ? 'admin' : mobileTab}
        cartCount={cartCount}
        onSelectHome={scrollToTop}
        onSelectMenu={() => scrollToMenuWithCategory('all')}
        onOpenBag={() => {
          setMobileTab('bag');
          setIsCheckoutOpen(true);
        }}
        onOpenAdmin={() => {
          setMobileTab('admin');
          setIsAdminOpen(true);
        }}
      />

      {/* Offline Connectivity Notice */}
      <OfflineIndicator />

      {/* Checkout & WhatsApp Handoff Drawer */}
      <CheckoutDrawer
        isOpen={isCheckoutOpen}
        onClose={() => {
          setIsCheckoutOpen(false);
          setMobileTab('menu');
        }}
        entries={cartEntries}
        kitchen={kitchenConfig}
        onIncrement={handleIncrement}
        onDecrement={handleDecrement}
        onClearCart={handleClearCart}
      />

      {/* Full Owner Admin Panel Modal */}
      <AdminPanelModal
        isOpen={isAdminOpen}
        onClose={() => {
          setIsAdminOpen(false);
          setMobileTab('home');
        }}
        config={kitchenConfig}
        menuItems={menuItems}
        credentials={adminCredentials}
        onSaveConfig={handleSaveKitchenConfig}
        onSaveMenuItems={handleSaveMenuItems}
        onSaveCredentials={handleSaveAdminCredentials}
      />
    </div>
  );
}
