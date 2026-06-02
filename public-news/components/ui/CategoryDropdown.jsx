"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

export default function CategoryDropdown() {
  const [open, setOpen] = useState(false);
  const [categories, setCategories] = useState([]);
  const fetched = useRef(false);
  const wrapperRef = useRef(null);
  const pathname = usePathname();

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open || fetched.current) return;
    fetched.current = true;
    const API = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:5000";
    fetch(`${API}/api/categories`)
      .then((r) => (r.ok ? r.json() : []))
      .then((data) => {
        const list = Array.isArray(data) ? data : data?.data || [];
        setCategories(list);
      })
      .catch(() => {});
  }, [open]);

  const isActive =
    pathname === "/category" || pathname.startsWith("/category/");

  return (
    <div
      ref={wrapperRef}
      className="relative"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <Link
        href="/category"
        className={cn(
          "relative px-3 py-2 text-sm font-bold rounded-md transition-colors duration-150",
          isActive
            ? "text-accent bg-accent/5"
            : "text-muted hover:text-accent hover:bg-soft"
        )}
        aria-expanded={open}
        aria-haspopup="true"
      >
        Categories
        <svg
          className={cn(
            "inline-block w-3 h-3 ml-1 transition-transform",
            open && "rotate-180"
          )}
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
        {isActive && (
          <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-accent" />
        )}
      </Link>

      {open && (
        <div className="absolute top-full left-0 mt-1 z-30 animate-fade-in-up">
          <div className="bg-paper border border-line rounded-xl shadow-lg p-4 min-w-[200px]" role="menu">
            {categories.length > 0 ? (
              <div className="grid gap-1">
                {categories.map((cat) => (
                  <Link
                    key={cat._id || cat.slug || cat.name}
                    href={`/category/${cat.slug || cat.name}`}
                    className="px-3 py-2 text-sm font-medium text-muted hover:text-accent hover:bg-soft rounded-lg transition-colors"
                    role="menuitem"
                  >
                    {cat.name}
                  </Link>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted px-3 py-2">Loading…</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
