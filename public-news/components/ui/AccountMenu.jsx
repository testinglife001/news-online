"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";

export default function AccountMenu() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const handleClick = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  if (!user) {
    return (
      <Link
        href="/login"
        className="px-3 py-1.5 text-xs font-bold border border-line rounded-lg hover:bg-soft transition-colors whitespace-nowrap"
      >
        Sign In
      </Link>
    );
  }

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen(!open)}
        className="w-8 h-8 rounded-full bg-accent/10 text-accent text-xs font-bold flex items-center justify-center hover:bg-accent/20 transition-colors"
        title={user.name || user.email}
      >
        {(user.name || user.email || "U").charAt(0).toUpperCase()}
      </button>

      {open && (
        <div className="absolute right-0 top-full mt-2 w-48 bg-paper border border-line rounded-xl shadow-lg z-50 py-2 animate-fade-in-up">
          <div className="px-4 py-2 border-b border-line">
            <p className="text-sm font-bold text-ink truncate">
              {user.name || "Reader"}
            </p>
            <p className="text-xs text-muted truncate">{user.email}</p>
          </div>
          <Link
            href="/profile"
            onClick={() => setOpen(false)}
            className="block px-4 py-2 text-sm text-ink hover:bg-soft transition-colors"
          >
            My Profile
          </Link>
          <Link
            href="/profile"
            onClick={() => setOpen(false)}
            className="block px-4 py-2 text-sm text-ink hover:bg-soft transition-colors"
          >
            Bookmarks
          </Link>
          <button
            onClick={() => {
              setOpen(false);
              logout();
            }}
            className="block w-full text-left px-4 py-2 text-sm text-rose hover:bg-rose/5 transition-colors"
          >
            Sign Out
          </button>
        </div>
      )}
    </div>
  );
}
