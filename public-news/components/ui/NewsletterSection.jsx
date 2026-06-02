"use client";

import { useState } from "react";

const API = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:5000";

export default function NewsletterSection({ source }) {
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [status, setStatus] = useState("idle");
  const [message, setMessage] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email.trim()) return;
    setStatus("loading");
    setMessage("");

    try {
      const res = await fetch(`${API}/api/newsletter/subscribe`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim(),
          name: name.trim() || undefined,
          source: source || "homepage",
        }),
      });

      const data = await res.json();

      if (res.ok || res.status === 201) {
        setStatus("success");
        setMessage(data.message || "Thanks for subscribing!");
        setEmail("");
        setName("");
      } else {
        setStatus("error");
        setMessage(data.message || "Something went wrong. Try again.");
      }
    } catch {
      setStatus("error");
      setMessage("Network error. Please try again.");
    }

    setTimeout(() => {
      setStatus("idle");
      setMessage("");
    }, 5000);
  };

  return (
    <section className="relative overflow-hidden border-y border-line bg-gradient-to-br from-accent/[0.04] via-blue/[0.02] to-green/[0.03]">
      <div className="absolute inset-0 pointer-events-none">
        <svg
          className="absolute -top-20 -right-20 w-72 h-72 text-accent/5"
          viewBox="0 0 200 200"
          fill="none"
        >
          <circle cx="100" cy="100" r="80" stroke="currentColor" strokeWidth="2" />
          <circle cx="100" cy="100" r="50" stroke="currentColor" strokeWidth="1" />
          <path d="M20 100h160M100 20v160" stroke="currentColor" strokeWidth="1" />
        </svg>
        <svg
          className="absolute -bottom-16 -left-16 w-56 h-56 text-blue/5"
          viewBox="0 0 200 200"
          fill="none"
        >
          <rect x="20" y="20" width="160" height="160" rx="20" stroke="currentColor" strokeWidth="2" />
          <rect x="45" y="45" width="110" height="110" rx="10" stroke="currentColor" strokeWidth="1" />
        </svg>
      </div>

      <div className="relative z-10 max-w-container mx-auto w-[calc(100%-32px)] py-16 sm:py-20">
        <div className="max-w-2xl mx-auto text-center">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-accent/10 mb-6">
            <svg className="w-7 h-7 text-accent" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
            </svg>
          </div>

          <h2 className="font-serif text-[clamp(28px,4vw,42px)] leading-[1.1] text-ink mb-4">
            Stay ahead with the latest stories
          </h2>
          <p className="text-muted text-lg leading-relaxed mb-8 max-w-lg mx-auto">
            Get the top news, reports, and articles delivered to your inbox.
            No spam, just the stories that matter.
          </p>

          <form onSubmit={handleSubmit} className="flex flex-col gap-3 max-w-md mx-auto">
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your name (optional)"
              className="w-full px-4 py-3 bg-paper border border-line rounded-xl text-sm text-ink placeholder:text-muted/50 focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/10 transition-all"
            />
            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email"
                required
                className="flex-1 px-4 py-3 bg-paper border border-line rounded-xl text-sm text-ink placeholder:text-muted/50 focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/10 transition-all"
              />
              <button
                type="submit"
                disabled={status === "loading"}
                className="px-6 py-3 bg-accent text-white text-sm font-bold rounded-xl hover:bg-accent-dark transition-colors shadow-md hover:shadow-lg whitespace-nowrap focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 disabled:opacity-50"
              >
                {status === "loading" ? "Subscribing..." : "Subscribe"}
              </button>
            </div>
          </form>

          {status === "success" && (
            <div className="mt-4 flex items-center justify-center gap-2 text-green text-sm font-medium animate-fade-in-up">
              <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
              </svg>
              {message}
            </div>
          )}

          {status === "error" && (
            <div className="mt-4 text-rose text-sm font-medium animate-fade-in-up">
              {message}
            </div>
          )}

          <p className="mt-4 text-xs text-muted/60">
            No spam. Unsubscribe anytime.
          </p>
        </div>
      </div>
    </section>
  );
}
