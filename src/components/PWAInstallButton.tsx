import { useEffect, useState } from 'react';
import { Check, Copy, Download, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  kitchenName: string;
  variant?: 'hero' | 'footer';
}

export function PWAInstallButton({
  kitchenName,
  variant = 'hero',
}: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);

  useEffect(() => {
    if (!showGuide) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowGuide(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [showGuide]);

  // Hide install triggers when already running as an installed standalone Android/iOS app
  if (isInstalled) {
    return null;
  }

  const handleTrigger = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (!accepted) {
        setShowGuide(true);
      }
      return;
    }
    setShowGuide(true);
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopiedUrl(true);
      window.setTimeout(() => setCopiedUrl(false), 2000);
    } catch {
      // Ignore restricted clipboard errors
    }
  };

  const buttonClasses =
    variant === 'hero'
      ? 'inline-flex min-h-[46px] cursor-pointer items-center gap-2 rounded-lg border border-[#D8D6CE] bg-white px-5 py-3 text-sm font-medium text-[#1A1918] transition-colors hover:border-[#1A1918] whitespace-nowrap shrink-0'
      : 'inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 text-sm font-medium text-[#1A1918] hover:text-[#B93815] whitespace-nowrap shrink-0';

  return (
    <>
      <button type="button" onClick={handleTrigger} className={buttonClasses}>
        {isInstallable ? (
          <Download className="h-4 w-4 text-[#B93815]" />
        ) : (
          <Smartphone className="h-4 w-4 text-[#B93815]" />
        )}
        <span>{isIOS ? 'Install on Phone' : 'Install Android App'}</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 sm:items-center sm:p-4 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-label="Install Android App Guide"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowGuide(false);
          }}
        >
          <div className="max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-t-2xl border border-[#E5E5E0] bg-white pb-[env(safe-area-inset-bottom)] shadow-2xl sm:rounded-2xl sm:pb-0">
            <div className="flex items-center justify-between border-b border-[#E5E5E0] px-6 py-4">
              <div className="flex items-center gap-3">
                <img
                  src="/pwa-192x192.png"
                  alt={`${kitchenName} Android app icon`}
                  className="h-10 w-10 rounded-xl border border-[#E5E5E0]"
                />
                <div>
                  <h2 className="font-display text-lg font-semibold text-[#1A1918]">
                    Install {kitchenName} App
                  </h2>
                  <p className="text-xs text-[#63615C]">
                    Runs full-screen on Android with offline menu support
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg text-[#63615C] hover:bg-[#F7F7F5] hover:text-[#1A1918]"
                aria-label="Close install instructions"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-5 px-6 py-5">
              {isInstallable && (
                <button
                  type="button"
                  onClick={async () => {
                    const accepted = await install();
                    if (accepted) setShowGuide(false);
                  }}
                  className="flex min-h-[46px] w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#B93815] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#9A2E10]"
                >
                  <Download className="h-4 w-4" />
                  Install App Now
                </button>
              )}

              {isIOS ? (
                <ol className="space-y-3 text-sm text-[#4A4844]">
                  <li className="flex gap-3">
                    <span className="font-semibold text-[#B93815] tabular-nums">01.</span>
                    <span>
                      Open this link in <strong>Safari</strong> on your iPhone.
                    </span>
                  </li>
                  <li className="flex gap-3">
                    <span className="font-semibold text-[#B93815] tabular-nums">02.</span>
                    <span>
                      Tap the <strong>Share</strong> icon in the bottom toolbar.
                    </span>
                  </li>
                  <li className="flex gap-3">
                    <span className="font-semibold text-[#B93815] tabular-nums">03.</span>
                    <span>
                      Scroll down and tap <strong>Add to Home Screen</strong>.
                    </span>
                  </li>
                </ol>
              ) : (
                <ol className="space-y-3 text-sm text-[#4A4844]">
                  <li className="flex gap-3">
                    <span className="font-semibold text-[#B93815] tabular-nums">01.</span>
                    <span>
                      Open your app link in <strong>Google Chrome</strong> on your Android phone.
                    </span>
                  </li>
                  <li className="flex gap-3">
                    <span className="font-semibold text-[#B93815] tabular-nums">02.</span>
                    <span>
                      Tap the <strong>⋮ Menu</strong> icon at the top-right corner of Chrome.
                    </span>
                  </li>
                  <li className="flex gap-3">
                    <span className="font-semibold text-[#B93815] tabular-nums">03.</span>
                    <span>
                      Tap <strong>Install app</strong> (or <strong>Add to Home screen</strong>) — it installs directly onto your Android home screen with its own app icon and full-screen view.
                    </span>
                  </li>
                </ol>
              )}

              <div className="rounded-xl border border-[#E5E5E0] bg-[#F7F7F5] p-4 text-xs leading-relaxed text-[#63615C]">
                <p className="font-semibold text-[#1A1918]">Need an APK file later?</p>
                <p className="mt-1">
                  This app already includes a complete Android Web App Manifest, adaptive maskable icons, and offline service worker. You can also generate a Play Store APK / AAB directly from your published URL using free PWABuilder.
                </p>
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={handleCopyLink}
                  className="flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-lg border border-[#1A1918] bg-[#1A1918] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#B93815] hover:border-[#B93815] whitespace-nowrap"
                >
                  {copiedUrl ? (
                    <>
                      <Check className="h-4 w-4" />
                      Link Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4" />
                      Copy App Link
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setShowGuide(false)}
                  className="flex min-h-[44px] cursor-pointer items-center justify-center rounded-lg border border-[#E5E5E0] bg-white px-5 py-2.5 text-sm font-medium text-[#1A1918] hover:bg-[#F7F7F5] whitespace-nowrap"
                >
                  Done
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
