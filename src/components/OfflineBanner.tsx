import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus.ts';

export function OfflineBanner() {
  const isOnline = useOnlineStatus();

  if (isOnline) {
    return null;
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-4 left-4 right-4 sm:left-1/2 sm:right-auto sm:-translate-x-1/2 z-40 pb-[env(safe-area-inset-bottom)]"
    >
      <div className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-2xl bg-[#0B2559] text-white border border-white/20 px-4 py-3 text-xs sm:text-sm font-medium shadow-[0_14px_36px_-10px_rgba(11,37,89,0.5)]">
        <WifiOff className="w-4 h-4 text-[#BFDBFE] shrink-0" aria-hidden="true" />
        <span>You are offline. Live weather updates resume when reconnected.</span>
      </div>
    </div>
  );
}
