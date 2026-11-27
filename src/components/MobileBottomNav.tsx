import { Home, ShieldCheck, ShoppingBag, UtensilsCrossed } from 'lucide-react';

export type MobileNavTab = 'home' | 'menu' | 'bag' | 'admin';

interface MobileBottomNavProps {
  activeTab: MobileNavTab;
  cartCount: number;
  onSelectHome: () => void;
  onSelectMenu: () => void;
  onOpenBag: () => void;
  onOpenAdmin: () => void;
}

export function MobileBottomNav({
  activeTab,
  cartCount,
  onSelectHome,
  onSelectMenu,
  onOpenBag,
  onOpenAdmin,
}: MobileBottomNavProps) {
  return (
    <nav
      aria-label="Mobile app navigation"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-[#E5E5E0] bg-white/95 backdrop-blur-md pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      <div className="grid h-[58px] grid-cols-4 items-center">
        <button
          type="button"
          onClick={onSelectHome}
          className={`flex h-full cursor-pointer flex-col items-center justify-center gap-0.5 transition-colors ${
            activeTab === 'home' ? 'text-[#B93815]' : 'text-[#63615C]'
          }`}
        >
          <Home className="h-5 w-5" strokeWidth={activeTab === 'home' ? 2.2 : 1.8} />
          <span className="text-[11px] font-medium leading-none">Home</span>
        </button>

        <button
          type="button"
          onClick={onSelectMenu}
          className={`flex h-full cursor-pointer flex-col items-center justify-center gap-0.5 transition-colors ${
            activeTab === 'menu' ? 'text-[#B93815]' : 'text-[#63615C]'
          }`}
        >
          <UtensilsCrossed
            className="h-5 w-5"
            strokeWidth={activeTab === 'menu' ? 2.2 : 1.8}
          />
          <span className="text-[11px] font-medium leading-none">Menu</span>
        </button>

        <button
          type="button"
          onClick={onOpenBag}
          className={`relative flex h-full cursor-pointer flex-col items-center justify-center gap-0.5 transition-colors ${
            activeTab === 'bag' || cartCount > 0 ? 'text-[#B93815]' : 'text-[#63615C]'
          }`}
        >
          <span className="relative">
            <ShoppingBag
              className="h-5 w-5"
              strokeWidth={activeTab === 'bag' || cartCount > 0 ? 2.2 : 1.8}
            />
            {cartCount > 0 && (
              <span className="absolute -top-1.5 -right-2.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#B93815] px-1 text-[10px] font-semibold text-white tabular-nums">
                {cartCount}
              </span>
            )}
          </span>
          <span className="text-[11px] font-medium leading-none">Bag</span>
        </button>

        <button
          type="button"
          onClick={onOpenAdmin}
          className={`flex h-full cursor-pointer flex-col items-center justify-center gap-0.5 transition-colors ${
            activeTab === 'admin' ? 'text-[#B93815]' : 'text-[#63615C]'
          }`}
        >
          <ShieldCheck
            className="h-5 w-5"
            strokeWidth={activeTab === 'admin' ? 2.2 : 1.8}
          />
          <span className="text-[11px] font-medium leading-none">Admin</span>
        </button>
      </div>
    </nav>
  );
}
