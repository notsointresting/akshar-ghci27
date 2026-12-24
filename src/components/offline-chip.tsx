"use client";

import { useSyncExternalStore } from "react";
import { CloudOff, Wifi } from "lucide-react";
import { T } from "@/lib/i18n";
import { cn } from "@/lib/utils";

function subscribe(cb: () => void) {
  window.addEventListener("online", cb);
  window.addEventListener("offline", cb);
  return () => {
    window.removeEventListener("online", cb);
    window.removeEventListener("offline", cb);
  };
}

export function useOnline(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => navigator.onLine,
    () => true,
  );
}

/** Always visible. Icon plus words, so colour is never the only signal. */
export function OfflineChip() {
  const online = useOnline();
  const l = online ? T.online : T.offline;
  return (
    <span
      role="status"
      className={cn(
        "inline-flex min-h-8 items-center gap-1.5 rounded-lg border px-2.5 text-sm font-semibold",
        online ? "border-transparent bg-chip text-primary-dark" : "border-amber-700 bg-amber-100 text-amber-900",
      )}
    >
      {online ? <Wifi size={16} aria-hidden /> : <CloudOff size={16} aria-hidden />}
      <span lang="te">{l.te}</span>
      <span lang="en" className="font-latin text-xs font-medium">
        {l.en}
      </span>
    </span>
  );
}
