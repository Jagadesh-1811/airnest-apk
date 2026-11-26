import { WifiOff } from "lucide-react";
import { useOnlineStatus } from "../hooks/useOnlineStatus";

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-20 md:bottom-4 left-4 z-50 flex items-center gap-2 rounded-xl bg-[#1E466B] text-[#FAFAFA] dark:bg-[#67BAF4] dark:text-[#0D0D0D] px-3.5 py-2 text-xs font-medium shadow-lg border border-[#67BAF4]/40 dark:border-[#1E466B]/30"
    >
      <WifiOff className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>Offline mode — Cached air tools &amp; logs active</span>
    </div>
  );
}
