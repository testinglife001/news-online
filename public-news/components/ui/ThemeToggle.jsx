"use client";

import { useEffect, useState, useRef } from "react";
import { cn } from "@/lib/utils";

const MODES = [
  { key: "light", label: "Light", icon: "sun" },
  { key: "dark", label: "Dark", icon: "moon" },
  { key: "system", label: "System", icon: "auto" },
];

function getStored() {
  try {
    const m = localStorage.getItem("theme-mode");
    const s = localStorage.getItem("theme-schedule");
    return {
      mode: m === "dark" || m === "system" ? m : "light",
      schedule: s ? JSON.parse(s) : null,
    };
  } catch { return { mode: "light", schedule: null }; }
}

function shouldBeDark(mode, schedule) {
  if (mode === "dark") return true;
  if (mode === "light") return false;
  if (typeof window === "undefined") return false;
  const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  if (schedule && schedule.start !== undefined && schedule.end !== undefined) {
    const hour = new Date().getHours();
    if (schedule.start <= schedule.end) {
      if (hour >= schedule.start && hour < schedule.end) return true;
    } else {
      if (hour >= schedule.start || hour < schedule.end) return true;
    }
    return false;
  }
  return prefersDark;
}

export default function ThemeToggle() {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState("light");
  const [schedule, setSchedule] = useState(null);
  const ref = useRef(null);

  useEffect(() => {
    const stored = getStored();
    setMode(stored.mode);
    setSchedule(stored.schedule);
    document.documentElement.classList.toggle("dark", shouldBeDark(stored.mode, stored.schedule));
  }, []);

  useEffect(() => {
    if (mode !== "system") return;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const handler = () => {
      document.documentElement.classList.toggle("dark", shouldBeDark(mode, schedule));
    };
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, [mode, schedule]);

  useEffect(() => {
    if (!open) return;
    const handler = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [open]);

  const applyMode = (m) => {
    setMode(m);
    localStorage.setItem("theme-mode", m);
    document.documentElement.classList.toggle("dark", shouldBeDark(m, schedule));
  };

  const applySchedule = (s) => {
    setSchedule(s);
    localStorage.setItem("theme-schedule", JSON.stringify(s));
    document.documentElement.classList.toggle("dark", shouldBeDark(mode, s));
  };

  const clearSchedule = () => {
    setSchedule(null);
    localStorage.removeItem("theme-schedule");
    document.documentElement.classList.toggle("dark", shouldBeDark(mode, null));
  };

  const icon = mode === "dark" ? "moon" : mode === "system" ? "auto" : "sun";

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen(!open)}
        className="relative w-9 h-9 flex items-center justify-center rounded-md hover:bg-soft transition-colors text-muted hover:text-accent press-effect"
        aria-label="Theme settings"
      >
        {icon === "moon" ? (
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
          </svg>
        ) : icon === "auto" ? (
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
          </svg>
        ) : (
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
          </svg>
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-full mt-1 z-50 bg-paper border border-line rounded-xl shadow-lg py-2 min-w-[200px] animate-fade-in-up">
          <p className="px-4 py-1.5 text-[10px] font-bold text-muted uppercase tracking-wider">
            Theme
          </p>
          <div className="flex gap-1 px-3 pb-2">
            {MODES.map((m) => (
              <button
                key={m.key}
                onClick={() => applyMode(m.key)}
                className={cn(
                  "flex-1 px-2 py-1.5 text-[11px] font-bold rounded-lg border transition-colors",
                  mode === m.key
                    ? "bg-accent text-white border-accent"
                    : "bg-paper text-muted border-line hover:text-accent hover:border-accent/30"
                )}
              >
                {m.label}
              </button>
            ))}
          </div>

          {mode === "system" && (
            <>
              <div className="border-t border-line my-1" />
              <p className="px-4 py-1.5 text-[10px] font-bold text-muted uppercase tracking-wider">
                Schedule
              </p>
              <div className="px-3 pb-2 space-y-2">
                <div className="flex gap-2 items-center">
                  <div className="flex-1">
                    <label className="block text-[10px] text-muted mb-0.5">From</label>
                    <select
                      value={schedule?.start ?? ""}
                      onChange={(e) => {
                        const h = parseInt(e.target.value);
                        applySchedule({ ...(schedule || {}), start: h });
                      }}
                      className="w-full px-2 py-1 text-[11px] border border-line rounded bg-paper text-ink focus:outline-none focus:border-accent"
                    >
                      <option value="">--</option>
                      {Array.from({ length: 24 }, (_, i) => (
                        <option key={i} value={i}>
                          {i.toString().padStart(2, "0")}:00
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="flex-1">
                    <label className="block text-[10px] text-muted mb-0.5">To</label>
                    <select
                      value={schedule?.end ?? ""}
                      onChange={(e) => {
                        const h = parseInt(e.target.value);
                        applySchedule({ ...(schedule || {}), end: h });
                      }}
                      className="w-full px-2 py-1 text-[11px] border border-line rounded bg-paper text-ink focus:outline-none focus:border-accent"
                    >
                      <option value="">--</option>
                      {Array.from({ length: 24 }, (_, i) => (
                        <option key={i} value={i}>
                          {i.toString().padStart(2, "0")}:00
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                {schedule && (
                  <button
                    onClick={clearSchedule}
                    className="text-[10px] text-muted hover:text-accent underline"
                  >
                    Clear schedule
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
