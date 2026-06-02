"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";

const SHORTCUTS = [
  { keys: "? /", label: "Toggle this help modal" },
  { keys: "s", label: "Go to search page" },
  { keys: "t", label: "Toggle dark mode" },
  { keys: "Esc", label: "Close modal" },
];

export default function KeyboardShortcuts() {
  const [open, setOpen] = useState(false);
  const router = useRouter();

  const handleKey = useCallback((e) => {
    const tag = e.target?.tagName?.toLowerCase?.();
    const isInput = tag === "input" || tag === "textarea" || tag === "select";
    if (e.key === "?" && !isInput) {
      e.preventDefault();
      setOpen((prev) => !prev);
    }
    if (e.key === "s" && !isInput) {
      e.preventDefault();
      router.push("/search");
    }
    if ((e.key === "t" || e.key === "T") && !isInput) {
      const root = document.documentElement;
      const isDark = root.classList.contains("dark");
      root.classList.toggle("dark", !isDark);
      try { localStorage.setItem("theme", isDark ? "light" : "dark"); } catch {}
    }
  }, [router]);

  useEffect(() => {
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [handleKey]);

  useEffect(() => {
    if (!open) return;
    const onEsc = (e) => { if (e.key === "Escape") setOpen(false); };
    window.addEventListener("keydown", onEsc);
    return () => window.removeEventListener("keydown", onEsc);
  }, [open]);

  return (
    <>
      {open && (
        <>
          <div className="fixed inset-0 bg-black/30 z-50" onClick={() => setOpen(false)} />
          <div
            className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-50 w-[360px] max-w-[calc(100%-32px)] bg-paper border border-line rounded-xl shadow-xl animate-fade-in-up"
            role="dialog"
            aria-label="Keyboard shortcuts"
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-line">
              <h2 className="font-bold text-ink text-sm">Keyboard Shortcuts</h2>
              <button
                onClick={() => setOpen(false)}
                className="text-muted hover:text-accent transition-colors"
                aria-label="Close"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="px-5 py-4 space-y-2.5">
              {SHORTCUTS.map((s) => (
                <div key={s.keys} className="flex items-center justify-between">
                  <span className="text-sm text-muted">{s.label}</span>
                  <kbd className="inline-flex items-center gap-0.5 px-2 py-0.5 text-xs font-bold bg-soft border border-line rounded text-ink">
                    {s.keys.split(" ").map((k, i) => (
                      <span key={i}>
                        {i > 0 && <span className="mx-0.5 text-muted">or</span>}
                        <span className="px-1.5 py-0.5 bg-paper border border-line rounded">{k}</span>
                      </span>
                    ))}
                  </kbd>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </>
  );
}
