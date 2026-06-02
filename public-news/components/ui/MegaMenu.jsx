"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

export default function MegaMenu() {
  const [open, setOpen] = useState(false);
  const [categories, setCategories] = useState([]);
  const [tags, setTags] = useState([]);
  const fetched = useRef(false);
  const wrapperRef = useRef(null);
  const pathname = usePathname();

  useEffect(() => { setOpen(false); }, [pathname]);

  useEffect(() => {
    if (!open || fetched.current) return;
    fetched.current = true;
    const API = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:5000";
    Promise.all([
      fetch(`${API}/api/categories`).then((r) => (r.ok ? r.json() : [])),
      fetch(`${API}/api/tags`).then((r) => (r.ok ? r.json() : [])),
    ])
      .then(([catData, tagData]) => {
        setCategories(Array.isArray(catData) ? catData : catData?.data || []);
        setTags(Array.isArray(tagData) ? tagData : tagData?.data || []);
      })
      .catch(() => {});
  }, [open]);

  const sections = [
    { href: "/home", label: "Home" },
    { href: "/news", label: "News" },
    { href: "/reports", label: "Reports" },
    { href: "/videos", label: "Videos" },
    { href: "/contents", label: "Contents" },
  ];

  const isActive = pathname.startsWith("/category") || pathname.startsWith("/tags");

  return (
    <div
      ref={wrapperRef}
      className="relative"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <button
        onClick={() => setOpen(!open)}
        className={cn(
          "relative px-3 py-2 text-sm font-bold rounded-md transition-colors duration-150",
          isActive || open
            ? "text-accent bg-accent/5"
            : "text-muted hover:text-accent hover:bg-soft"
        )}
        aria-expanded={open}
        aria-haspopup="true"
      >
        Explore
        <svg
          className={cn("inline-block w-3 h-3 ml-1 transition-transform", open && "rotate-180")}
          fill="none" viewBox="0 0 24 24" stroke="currentColor"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {open && (
        <div className="absolute top-full left-0 mt-1 z-30 animate-fade-in-up">
          <div className="bg-paper border border-line rounded-xl shadow-lg p-5 min-w-[480px]" role="menu">
            <div className="grid grid-cols-2 gap-6">
              <div>
                <p className="text-xs font-bold text-muted uppercase tracking-widest mb-2">Sections</p>
                <div className="space-y-1">
                  {sections.map((s) => (
                    <Link
                      key={s.href}
                      href={s.href}
                      className="block px-3 py-2 text-sm font-bold text-ink hover:text-accent hover:bg-soft rounded-lg transition-colors"
                    >
                      {s.label}
                    </Link>
                  ))}
                </div>
              </div>
              <div>
                <p className="text-xs font-bold text-muted uppercase tracking-widest mb-2">Categories</p>
                <div className="space-y-1 max-h-[200px] overflow-y-auto">
                  {categories.length > 0 ? categories.slice(0, 10).map((cat) => (
                    <Link
                      key={cat._id || cat.slug || cat.name}
                      href={`/category/${cat.slug || cat.name}`}
                      className="block px-3 py-1.5 text-sm text-muted hover:text-accent hover:bg-soft rounded-lg transition-colors"
                    >
                      {cat.name}
                    </Link>
                  )) : (
                    <p className="text-sm text-muted px-3 py-1.5">Loading…</p>
                  )}
                </div>
                {tags.length > 0 && (
                  <>
                    <p className="text-xs font-bold text-muted uppercase tracking-widest mb-2 mt-3">Popular Tags</p>
                    <div className="flex flex-wrap gap-1">
                      {tags.slice(0, 6).map((tag) => (
                        <Link
                          key={tag._id || tag.slug || tag.name || tag}
                          href={`/tags/${encodeURIComponent(tag.slug || tag.name || tag)}`}
                          className="px-2.5 py-1 text-xs font-medium text-muted hover:text-accent border border-line rounded-full hover:border-accent/30 transition-colors"
                        >
                          {tag.name || tag}
                        </Link>
                      ))}
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
