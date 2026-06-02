"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

export default function PWARegister() {
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
  }, []);

  useEffect(() => {
    setOffline(!navigator.onLine);
    const onOffline = () => setOffline(true);
    const onOnline = () => setOffline(false);
    window.addEventListener("offline", onOffline);
    window.addEventListener("online", onOnline);
    return () => {
      window.removeEventListener("offline", onOffline);
      window.removeEventListener("online", onOnline);
    };
  }, []);

  return offline ? (
    <div
      className={cn(
        "fixed top-0 left-0 right-0 z-[60] bg-amber-500 text-white text-center text-sm font-bold py-2 px-4",
        "pb-[calc(8px+env(safe-area-inset-top))]"
      )}
      role="alert"
    >
      <div className="flex items-center justify-center gap-2">
        <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z" />
        </svg>
        No internet connection — some content may be unavailable
      </div>
    </div>
  ) : null;
}
