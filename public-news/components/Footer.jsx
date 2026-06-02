"use client";

import { useState } from "react";
import Link from "next/link";
import { SITE_NAME } from "@/lib/site";

const API = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:5000";

const socialDefaults = [
  { label: "Twitter / X", key: "twitter", icon: "M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" },
  { label: "Facebook", key: "facebook", icon: "M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" },
  { label: "LinkedIn", key: "linkedin", icon: "M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" },
];

function SocialIcon({ path }) {
  return (
    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
      <path d={path} />
    </svg>
  );
}

export default function Footer() {
  const year = new Date().getFullYear();
  const [email, setEmail] = useState("");
  const [subscribed, setSubscribed] = useState(false);
  const [subLoading, setSubLoading] = useState(false);

  const socialLinks = socialDefaults.map((s) => ({
    ...s,
    href: process.env[`NEXT_PUBLIC_SOCIAL_${s.key.toUpperCase()}`] || "#",
  }));

  const handleSubscribe = async (e) => {
    e.preventDefault();
    if (!email) return;
    setSubLoading(true);
    try {
      const res = await fetch(`${API}/api/newsletter/subscribe`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      if (res.ok) setSubscribed(true);
    } catch (_) {}
    setSubLoading(false);
  };

  return (
    <footer className="border-t border-line bg-soft text-muted text-sm">
      <div className="max-w-container mx-auto w-[calc(100%-32px)] py-12">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          <div className="space-y-3">
            <Link href="/" className="font-black text-lg tracking-normal">
              <span className="text-accent">News</span> Online
            </Link>
            <p className="leading-relaxed">
              Publishes public news, reports, articles, and image-rich stories
              optimized for search discovery.
            </p>
            <div className="flex items-center gap-3 pt-1">
              {socialLinks.filter((s) => s.href !== "#").map((s) => (
                <a
                  key={s.label}
                  href={s.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={s.label}
                  className="text-muted hover:text-accent transition-colors"
                >
                  <SocialIcon path={s.icon} />
                </a>
              ))}
              <a
                href="/feed.xml"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="RSS Feed"
                className="text-muted hover:text-accent transition-colors"
              >
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M19.199 24C19.199 13.467 10.533 4.801 0 4.801V0c13.233 0 24 10.767 24 24h-4.801zM3.291 17.415c1.814 0 3.293 1.479 3.293 3.295 0 1.813-1.479 3.29-3.293 3.29C1.48 24 0 22.523 0 20.71c0-1.816 1.48-3.295 3.291-3.295zM15.91 24h-4.804c0-6.128-4.978-11.106-11.106-11.106V8.09C10.926 8.09 15.91 13.074 15.91 24z" /></svg>
              </a>
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="text-ink font-bold text-xs uppercase tracking-widest">
              Sections
            </h3>
            <ul className="space-y-2">
              {[
                { href: "/home", label: "Home" },
                { href: "/news", label: "News" },
                { href: "/reports", label: "Reports" },
                { href: "/contents", label: "Contents" },
                { href: "/videos", label: "Videos" },
                { href: "/saved", label: "Saved" },
                { href: "/guidance", label: "Guidance" },
                { href: "/about", label: "About" },
                { href: "/contact", label: "Contact" },
              ].map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="hover:text-accent transition-colors"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-3">
            <h3 className="text-ink font-bold text-xs uppercase tracking-widest">
              Browse
            </h3>
            <ul className="space-y-2">
              {[
                { href: "/category", label: "Categories" },
                { href: "/tags", label: "Tags" },
                { href: "/videos", label: "Videos" },
                { href: "/saved", label: "Saved" },
              ].map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="hover:text-accent transition-colors"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-3">
            <h3 className="text-ink font-bold text-xs uppercase tracking-widest">
              Stay Connected
            </h3>
            <p className="leading-relaxed">
              Get the latest stories delivered to your inbox.
            </p>
            {subscribed ? (
              <p className="text-accent text-sm font-bold">Thanks for subscribing!</p>
            ) : (
              <form onSubmit={handleSubscribe} className="flex gap-2">
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Your email"
                  required
                  className="flex-1 px-3 py-2 text-sm border border-line rounded bg-paper text-ink placeholder:text-muted/50 focus:outline-none focus:border-accent transition-colors"
                />
                <button
                  type="submit"
                  disabled={subLoading}
                  className="px-4 py-2 bg-accent text-white text-sm font-bold rounded hover:bg-accent-dark transition-colors whitespace-nowrap disabled:opacity-50"
                >
                  {subLoading ? "..." : "Subscribe"}
                </button>
              </form>
            )}
          </div>
        </div>

          <div className="mt-10 pt-6 border-t border-line flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-muted/70">
          <p>&copy; {year} {SITE_NAME}. All rights reserved.</p>
          <div className="flex items-center gap-4">
            <Link href="/privacy" className="hover:text-accent transition-colors">Privacy</Link>
            <Link href="/terms" className="hover:text-accent transition-colors">Terms</Link>
            <button
              onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
              className="hover:text-accent transition-colors flex items-center gap-1"
            >
              <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 10l7-7m0 0l7 7m-7-7v18" /></svg>
              Back to top
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
