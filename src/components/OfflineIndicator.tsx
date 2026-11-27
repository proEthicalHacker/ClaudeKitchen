import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed right-4 bottom-20 left-4 z-40 mx-auto flex max-w-md items-center gap-2.5 rounded-xl border border-[#F5C2B4] bg-[#FFF7F5] px-4 py-2.5 text-xs font-medium text-[#9A2E10] shadow-md md:bottom-5 md:left-5 md:right-auto"
    >
      <WifiOff className="h-4 w-4 shrink-0 text-[#B93815]" />
      <span>Offline Mode — Menu is cached. Reconnect to send WhatsApp orders.</span>
    </div>
  );
}
