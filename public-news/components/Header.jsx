"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import ThemeToggle from "@/components/ui/ThemeToggle";
import SearchBar from "@/components/ui/SearchBar";
import MegaMenu from "@/components/ui/MegaMenu";
import AccountMenu from "@/components/ui/AccountMenu";

const desktopLinks = [
  { href: "/home", label: "Home" },
  { href: "/news", label: "News" },
  { href: "/reports", label: "Reports" },
  { href: "/videos", label: "Videos" },
  { href: "/contents", label: "Contents" },
  { href: "/saved", label: "Saved" },
  { href: "/guidance", label: "Guide" },
  { href: "/about", label: "About" },
  { href: "/tags", label: "Tags" },
];

const mobileLinks = [
  { href: "/home", label: "Home" },
  { href: "/news", label: "News" },
  { href: "/reports", label: "Reports" },
  { href: "/videos", label: "Videos" },
  { href: "/contents", label: "Contents" },
  { href: "/saved", label: "Saved" },
  { href: "/guidance", label: "Guide" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
  { href: "/category", label: "Categories" },
  { href: "/tags", label: "Tags" },
];

export default function Header() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  return (
    <header
      className={cn(
        "sticky top-0 z-30 transition-all duration-300",
        scrolled
          ? "shadow-lg bg-paper/80 backdrop-blur-md border-b border-line"
          : "bg-paper border-b border-line"
      )}
    >
      <div className={cn(
        "max-w-container mx-auto w-[calc(100%-32px)] flex items-center justify-between gap-6 transition-all duration-300",
        scrolled ? "min-h-[56px]" : "min-h-[64px]"
      )}>
        <Link href="/" className="font-black text-[22px] tracking-normal whitespace-nowrap">
          <span className="text-accent">News</span> Online
        </Link>

        <nav className="hidden md:flex items-center gap-1" aria-label="Main navigation">
          {desktopLinks.map((link) => {
            const isActive = pathname === link.href || pathname.startsWith(link.href + "/");
            return (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  "relative px-3 py-2 text-sm font-bold rounded-md transition-colors duration-150 after:absolute after:bottom-0 after:left-1/2 after:-translate-x-1/2 after:h-[3px] after:rounded-full after:bg-accent after:transition-all after:duration-200",
                  isActive
                    ? "text-accent after:w-[60%]"
                    : "text-muted hover:text-accent after:w-0 hover:after:w-[60%]"
                )}
              >
                {link.label}
              </Link>
            );
          })}
          <MegaMenu />
        </nav>

        <div className="flex items-center gap-1">
          <SearchBar />
          <ThemeToggle />
          <AccountMenu />
          <button
            onClick={() => setMenuOpen(!menuOpen)}
            className="md:hidden relative w-9 h-9 flex items-center justify-center rounded-md hover:bg-soft transition-colors press-effect"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
          >
            <div className="w-5 flex flex-col gap-1">
              <span
                className={cn(
                  "block h-0.5 rounded-full bg-ink transition-all duration-200",
                  menuOpen && "rotate-45 translate-y-[3px]"
                )}
              />
              <span
                className={cn(
                  "block h-0.5 rounded-full bg-ink transition-all duration-200",
                  menuOpen && "opacity-0"
                )}
              />
              <span
                className={cn(
                  "block h-0.5 rounded-full bg-ink transition-all duration-200",
                  menuOpen && "-rotate-45 -translate-y-[3px]"
                )}
              />
            </div>
          </button>
        </div>
      </div>

      <div
        className={cn(
          "fixed inset-0 bg-black/20 z-10 md:hidden transition-opacity duration-200",
          menuOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
        )}
        onClick={() => setMenuOpen(false)}
      />
      <div
        className={cn(
          "absolute top-full left-0 right-0 bg-paper border-b border-line shadow-lg z-20 md:hidden transition-all duration-200",
          menuOpen
            ? "opacity-100 translate-y-0 pointer-events-auto"
            : "opacity-0 -translate-y-2 pointer-events-none"
        )}
      >
        <nav className="flex flex-col p-4 gap-1">
          {mobileLinks.map((link) => {
            const isActive = pathname === link.href || pathname.startsWith(link.href + "/");
            return (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  "px-4 py-3 text-sm font-bold rounded-lg transition-colors",
                  isActive
                    ? "text-accent bg-accent/5"
                    : "text-muted hover:text-accent hover:bg-soft"
                )}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>
      </div>

      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-paper border-t border-line flex items-center justify-around py-2 safe-area-bottom" aria-label="Mobile navigation">
        {mobileLinks.slice(0, 5).map((link) => {
          const isActive = pathname === link.href || pathname.startsWith(link.href + "/");
          return (
            <Link
              key={link.href}
              href={link.href}
              className={cn(
                "flex flex-col items-center gap-0.5 px-2 py-1 text-[10px] font-bold transition-colors rounded-md",
                isActive ? "text-accent" : "text-muted hover:text-accent"
              )}
            >
              {link.label === "Home" && (
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" /></svg>
              )}
              {link.label === "News" && (
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 20H5a2 2 0 01-2-2V6a2 2 0 012-2h10a2 2 0 012 2v1m2 13a2 2 0 01-2-2V7m2 13a2 2 0 002-2V9a2 2 0 00-2-2h-2m-4-3H9M7 16h6M7 8h6v4H7V8z" /></svg>
              )}
              {link.label === "Reports" && (
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
              )}
              {link.label === "Videos" && (
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" /></svg>
              )}
              {link.label === "Saved" && (
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" /></svg>
              )}
              {link.label === "Contents" && (
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h7" /></svg>
              )}
              {link.label === "About" && (
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
              )}
              {link.label === "Contact" && (
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>
              )}
              {link.label === "Categories" && (
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" /></svg>
              )}
              <span>{link.label}</span>
            </Link>
          );
        })}
      </nav>
    </header>
  );
}
