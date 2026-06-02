"use client";

import { useState, useEffect } from "react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/context/AuthContext";

const API = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:5000";

function getLocalBookmarks() {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem("news-bookmarks") || "[]");
  } catch {
    return [];
  }
}

function setLocalBookmarks(bookmarks) {
  try {
    localStorage.setItem("news-bookmarks", JSON.stringify(bookmarks));
  } catch {}
}

function getCollections() {
  if (typeof window === "undefined") return ["default"];
  try {
    return JSON.parse(localStorage.getItem("news-collections") || '["default"]');
  } catch { return ["default"]; }
}

function saveCollections(list) {
  try { localStorage.setItem("news-collections", JSON.stringify(list)); } catch {}
}

function isLocallyBookmarked(slug) {
  return getLocalBookmarks().some((b) => b.slug === slug);
}

function toggleLocalBookmark(item, collection) {
  const bookmarks = getLocalBookmarks();
  const exists = bookmarks.some((b) => b.slug === item.slug);
  const updated = exists
    ? bookmarks.filter((b) => b.slug !== item.slug)
    : [
        ...bookmarks,
        {
          slug: item.slug,
          title: item.title,
          kind: item.kind,
          image: item.heroImage?.cloudinary_secure_url || item.og_image || "",
          collection: collection || "default",
          bookmarkedAt: Date.now(),
        },
      ];
  setLocalBookmarks(updated);
  return !exists;
}

async function checkServerBookmark(slug, token) {
  try {
    const res = await fetch(`${API}/api/bookmarks/check/${slug}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      const data = await res.json();
      return data.bookmarked;
    }
  } catch {}
  return null;
}

async function toggleServerBookmark(item, token) {
  try {
    const res = await fetch(`${API}/api/bookmarks/toggle`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        slug: item.slug,
        title: item.title,
        kind: item.kind,
        image: item.heroImage?.cloudinary_secure_url || item.og_image || "",
      }),
    });
    if (res.ok) {
      const data = await res.json();
      return data.bookmarked;
    }
  } catch {}
  return null;
}

export default function BookmarkButton({ item, className }) {
  const { user, token } = useAuth();
  const [active, setActive] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showPicker, setShowPicker] = useState(false);
  const [collections, setCollections] = useState([]);

  useEffect(() => {
    if (user && token) {
      checkServerBookmark(item.slug, token).then((serverActive) => {
        if (serverActive !== null) setActive(serverActive);
        else setActive(isLocallyBookmarked(item.slug));
      });
    } else {
      setActive(isLocallyBookmarked(item.slug));
    }
  }, [item.slug, user, token]);

  const handleClick = async () => {
    if (active) {
      setLoading(true);
      if (user && token) {
        const result = await toggleServerBookmark(item, token);
        if (result !== null) setActive(result);
        else setActive(toggleLocalBookmark(item));
      } else {
        setActive(toggleLocalBookmark(item));
      }
      setLoading(false);
    } else {
      setCollections(getCollections().filter((c) => c !== "default"));
      setShowPicker(true);
    }
  };

  const handlePickCollection = async (collection) => {
    setShowPicker(false);
    setLoading(true);
    if (user && token) {
      const result = await toggleServerBookmark(item, token);
      if (result !== null) setActive(result);
      else setActive(toggleLocalBookmark(item, collection));
    } else {
      setActive(toggleLocalBookmark(item, collection));
    }
    setLoading(false);
  };

  return (
    <div className="relative inline-flex">
      <button
        onClick={handleClick}
        disabled={loading}
        className={cn(
          "inline-flex items-center gap-2 px-3 py-2 border border-line rounded-lg text-xs font-bold transition-colors",
          active
            ? "text-accent border-accent/30 bg-accent/5"
            : "text-muted hover:text-accent hover:border-accent/30",
          className
        )}
        aria-label={active ? "Remove bookmark" : "Bookmark this article"}
      >
        <svg
          className="w-4 h-4"
          fill={active ? "currentColor" : "none"}
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z"
          />
        </svg>
        {loading ? "..." : active ? "Bookmarked" : "Bookmark"}
      </button>

      {showPicker && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setShowPicker(false)} />
          <div className="absolute top-full left-0 mt-1 z-50 bg-paper border border-line rounded-xl shadow-lg py-2 min-w-[180px] animate-fade-in-up">
            <p className="px-4 py-1.5 text-[10px] font-bold text-muted uppercase tracking-wider">
              Save to collection
            </p>
            <button
              onClick={() => handlePickCollection("default")}
              className="block w-full text-left px-4 py-2 text-sm text-ink hover:bg-soft transition-colors"
            >
              General
            </button>
            {collections.map((c) => (
              <button
                key={c}
                onClick={() => handlePickCollection(c)}
                className="block w-full text-left px-4 py-2 text-sm text-ink hover:bg-soft transition-colors"
              >
                {c}
              </button>
            ))}
            <div className="border-t border-line mt-1 pt-1 px-4">
              <AddCollectionForm onCreated={handlePickCollection} />
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function AddCollectionForm({ onCreated }) {
  const [name, setName] = useState("");

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    const list = getCollections();
    if (list.includes(trimmed)) return;
    list.push(trimmed);
    saveCollections(list);
    setName("");
    onCreated(trimmed);
  };

  return (
    <form onSubmit={handleSubmit} className="flex gap-1 py-1">
      <input
        type="text"
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="New collection"
        className="flex-1 px-2 py-1 text-xs border border-line rounded bg-paper text-ink placeholder:text-muted/50 focus:outline-none focus:border-accent"
      />
      <button
        type="submit"
        disabled={!name.trim()}
        className="px-2 py-1 text-xs font-bold text-white bg-accent rounded hover:bg-accent-dark disabled:opacity-50 transition-colors"
      >
        +
      </button>
    </form>
  );
}

export function BookmarkList() {
  const { user, token } = useAuth();
  const [bookmarks, setBookmarks] = useState([]);
  const [mounted, setMounted] = useState(false);
  const [filter, setFilter] = useState("all");
  const [collections, setCollections] = useState([]);
  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    setCollections(getCollections());
  }, []);

  useEffect(() => {
    if (!mounted) return;
    if (user && token) {
      fetch(`${API}/api/bookmarks`, {
        headers: { Authorization: `Bearer ${token}` },
      })
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (data?.data) setBookmarks(data.data);
        })
        .catch(() => setBookmarks(getLocalBookmarks()));
    } else {
      setBookmarks(getLocalBookmarks());
    }
  }, [user, token, mounted]);

  if (!mounted || bookmarks.length === 0) return null;

  const { default: Link } = require("next/link");
  const { getItemHref } = require("@/lib/utils");

  const filtered = filter === "all"
    ? bookmarks
    : bookmarks.filter((b) => (b.collection || "default") === filter);

  const allCollections = ["all", "default", ...collections.filter((c) => c !== "default")];

  return (
    <div>
      <div className="flex items-baseline justify-between border-b-2 border-ink pb-2.5 mb-4">
        <div className="flex items-baseline gap-2.5">
          <span className="w-1 h-4 bg-accent rounded-full shrink-0" />
          <h2 className="font-serif text-xl m-0">
            Bookmarks ({bookmarks.length})
          </h2>
        </div>
      </div>

      {allCollections.length > 1 && (
        <div className="flex flex-wrap gap-1.5 mb-4">
          {allCollections.map((c) => (
            <button
              key={c}
              onClick={() => setFilter(c)}
              className={`px-3 py-1 text-[11px] font-bold rounded-full border transition-colors ${
                filter === c
                  ? "bg-accent text-white border-accent"
                  : "bg-paper text-muted border-line hover:text-accent hover:border-accent/30"
              }`}
            >
              {c === "all" ? "All" : c === "default" ? "General" : c}
            </button>
          ))}
        </div>
      )}

      <div className="space-y-3">
        {filtered.map((item) => (
          <div key={item.slug || item._id} className="group flex items-center justify-between">
            <Link
              href={getItemHref(item)}
              className="flex items-center gap-3 flex-1 min-w-0"
            >
              {item.image && (
                <img
                  src={item.image}
                  alt=""
                  className="w-10 h-10 rounded object-cover bg-soft shrink-0"
                />
              )}
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold text-ink leading-snug group-hover:text-accent transition-colors line-clamp-2">
                  {item.title}
                </p>
                <p className="text-[11px] text-muted uppercase tracking-wider font-bold mt-0.5">
                  {item.kind || "Story"}
                  {item.collection && item.collection !== "default" && (
                    <span className="ml-2 opacity-50">· {item.collection}</span>
                  )}
                </p>
              </div>
            </Link>
          </div>
        ))}
      </div>
    </div>
  );
}
