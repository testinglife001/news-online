"use client";

import { useState, useEffect } from "react";
import { cn } from "@/lib/utils";

const CONSENT_KEY = "news-cookie-consent";

export default function CookieConsent() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    try {
      if (localStorage.getItem(CONSENT_KEY) !== "true") setVisible(true);
    } catch { setVisible(true); }
  }, []);

  const accept = () => {
    try { localStorage.setItem(CONSENT_KEY, "true"); } catch {}
    setVisible(false);
  };

  if (!visible) return null;

  return (
    <div
      className={cn(
        "fixed bottom-0 left-0 right-0 z-50 bg-paper border-t border-line shadow-lg animate-fade-in-up",
        "pb-[calc(16px+env(safe-area-inset-bottom))]"
      )}
      role="dialog"
      aria-label="Cookie consent"
    >
      <div className="max-w-container mx-auto w-[calc(100%-32px)] py-4 flex flex-col sm:flex-row items-start sm:items-center gap-4">
        <div className="flex-1 text-sm text-muted leading-relaxed">
          We use cookies to improve your experience. By continuing, you agree to our use of cookies.
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <button
            onClick={accept}
            className="px-4 py-2 bg-accent text-white text-sm font-bold rounded-lg hover:bg-accent-dark transition-colors"
          >
            Accept All
          </button>
          <button
            onClick={accept}
            className="px-4 py-2 border border-line text-muted text-sm font-bold rounded-lg hover:text-ink hover:border-accent/30 transition-colors"
          >
            Essential Only
          </button>
        </div>
      </div>
    </div>
  );
}
