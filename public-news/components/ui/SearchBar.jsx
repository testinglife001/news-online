"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { cn, getItemHref, getImageUrl } from "@/lib/utils";

const API = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:5000";

const RECENT_KEY = "news_recent_searches";
const MAX_RECENT = 5;

function getRecent() {
  try {
    return JSON.parse(localStorage.getItem(RECENT_KEY) || "[]");
  } catch { return []; }
}

function addRecent(query) {
  try {
    const list = [query, ...getRecent().filter((q) => q !== query)].slice(0, MAX_RECENT);
    localStorage.setItem(RECENT_KEY, JSON.stringify(list));
  } catch {}
}

export default function SearchBar() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const [recent, setRecent] = useState([]);
  const inputRef = useRef(null);
  const wrapperRef = useRef(null);
  const router = useRouter();

  useEffect(() => {
    if (!open) {
      setQuery("");
      setResults([]);
      setSelectedIndex(-1);
      return;
    }
    setRecent(getRecent());
    inputRef.current?.focus();
  }, [open]);

  const handleSearch = (term) => {
    const q = term.trim();
    if (!q) return;
    addRecent(q);
    setRecent(getRecent());
    router.push(`/search?q=${encodeURIComponent(q)}`);
    setOpen(false);
  };

  const searchApi = useCallback(async (term) => {
    if (!term.trim() || term.trim().length < 2) {
      setResults([]);
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(`${API}/api/search/quick-search?q=${encodeURIComponent(term.trim())}&limit=8`);
      if (res.ok) {
        const data = await res.json();
        setResults(data.items || []);
      }
    } catch {
      setResults([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => searchApi(query), 200);
    return () => clearTimeout(timer);
  }, [query, searchApi]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") {
        setOpen(false);
        return;
      }
      if (e.key === "ArrowDown") {
        e.preventDefault();
        setSelectedIndex((prev) => (prev < results.length - 1 ? prev + 1 : 0));
      }
      if (e.key === "ArrowUp") {
        e.preventDefault();
        setSelectedIndex((prev) => (prev > 0 ? prev - 1 : results.length - 1));
      }
      if (e.key === "Enter") {
        e.preventDefault();
        if (selectedIndex >= 0 && results[selectedIndex]) {
          router.push(getItemHref(results[selectedIndex]));
          setOpen(false);
        } else if (query.trim()) {
          handleSearch(query);
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, results, selectedIndex, query, router]);

  return (
    <div ref={wrapperRef} className="relative">
      <button
        onClick={() => setOpen(!open)}
        className="relative w-9 h-9 flex items-center justify-center rounded-md hover:bg-soft transition-colors text-muted hover:text-accent press-effect"
        aria-label="Search"
      >
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
          />
        </svg>
      </button>

      {open && (
        <>
          <div
            className="fixed inset-0 z-20"
            onClick={() => setOpen(false)}
            aria-hidden
          />
          <div
            className="absolute top-full right-0 mt-2 w-[360px] sm:w-[480px] z-30 bg-paper border border-line rounded-xl shadow-lg animate-fade-in-up overflow-hidden"
            role="dialog"
            aria-label="Search results"
          >
            <div className="flex items-center gap-2 p-3 border-b border-line">
              <svg className="w-5 h-5 text-muted shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search articles, news, reports..."
                className="flex-1 bg-transparent border-none outline-none text-sm text-ink placeholder:text-muted/50"
                aria-autocomplete="list"
                aria-controls="search-results"
                aria-expanded={query.trim().length > 0}
              />
              {query && (
                <button
                  onClick={() => setQuery("")}
                  className="text-muted hover:text-accent transition-colors"
                  aria-label="Clear search"
                >
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              )}
            </div>

            {query.trim() && (
              <div className="max-h-[360px] overflow-y-auto" role="listbox" id="search-results">
                {loading ? (
                  <div className="px-3 py-6 text-center text-sm text-muted">
                    Searching…
                  </div>
                ) : results.length > 0 ? (
                  <div className="py-2">
                    {results.map((item, i) => (
                      <Link
                        key={item._id || item.slug}
                        href={getItemHref(item)}
                        onClick={() => setOpen(false)}
                        className={cn(
                          "flex items-center gap-3 px-3 py-2.5 hover:bg-soft transition-colors",
                          i === selectedIndex && "bg-soft"
                        )}
                        role="option"
                        aria-selected={i === selectedIndex}
                      >
                        <img
                          src={getImageUrl(item)}
                          alt=""
                          className="w-10 h-10 rounded object-cover bg-soft shrink-0"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-bold text-ink truncate">
                            {item.title}
                          </p>
                          <p className="text-xs text-muted truncate">
                            {item.kind || item.category?.name || "Story"}
                          </p>
                        </div>
                      </Link>
                    ))}
                    <button
                      onClick={() => handleSearch(query)}
                      className="flex items-center justify-center gap-1 w-full px-3 py-3 text-sm font-bold text-accent hover:bg-soft transition-colors border-t border-line mt-1"
                    >
                      View all results
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                      </svg>
                    </button>
                  </div>
                ) : (
                  <div className="px-3 py-6 text-center text-sm text-muted">
                    No results found for &ldquo;{query}&rdquo;
                  </div>
                )}
              </div>
            )}

            {!query.trim() && (
              <div className="px-3 py-4">
                {recent.length > 0 && (
                  <div className="mb-3 px-1">
                    <p className="text-[10px] font-bold text-muted uppercase tracking-wider mb-2">
                      Recent searches
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {recent.map((q) => (
                        <button
                          key={q}
                          onClick={() => handleSearch(q)}
                          className="px-2.5 py-1 text-xs font-medium text-muted hover:text-accent bg-soft hover:bg-accent/5 rounded-full transition-colors"
                        >
                          {q}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                <p className="text-center text-sm text-muted">
                  Start typing to search…
                </p>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
