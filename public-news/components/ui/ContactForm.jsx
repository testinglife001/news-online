"use client";

import { useState, useCallback } from "react";
import { cn } from "@/lib/utils";
import RecaptchaWidget from "./RecaptchaWidget";

const API = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:5000";

export default function ContactForm({ className }) {
  const [form, setForm] = useState({ name: "", email: "", subject: "", message: "" });
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [recaptchaToken, setRecaptchaToken] = useState(null);

  const handleToken = useCallback((token) => setRecaptchaToken(token), []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (!recaptchaToken) {
      setError("Please complete the reCAPTCHA verification.");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(`${API}/api/contact`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, recaptchaToken }),
      });
      if (!res.ok) throw new Error((await res.json()).message || "Failed to send");
      setSent(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (sent) {
    return (
      <div className={cn("text-center py-8", className)}>
        <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
          </svg>
        </div>
        <p className="font-bold text-ink">Message sent!</p>
        <p className="text-muted text-sm mt-1">We&apos;ll get back to you soon.</p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className={cn("space-y-4", className)}>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-bold text-ink mb-1">Name</label>
          <input type="text" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required
            className="w-full px-4 py-2.5 border border-line rounded-lg text-sm focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/10 bg-paper" />
        </div>
        <div>
          <label className="block text-sm font-bold text-ink mb-1">Email</label>
          <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required
            className="w-full px-4 py-2.5 border border-line rounded-lg text-sm focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/10 bg-paper" />
        </div>
      </div>
      <div>
        <label className="block text-sm font-bold text-ink mb-1">Subject</label>
        <input type="text" value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} required
          className="w-full px-4 py-2.5 border border-line rounded-lg text-sm focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/10 bg-paper" />
      </div>
      <div>
        <label className="block text-sm font-bold text-ink mb-1">Message</label>
        <textarea value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} required rows={5}
          className="w-full px-4 py-2.5 border border-line rounded-lg text-sm focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/10 bg-paper resize-none" />
      </div>
      {error && <p className="text-rose text-sm font-medium">{error}</p>}
      <RecaptchaWidget onToken={handleToken} />
      <button type="submit" disabled={loading}
        className="px-6 py-2.5 bg-accent text-white text-sm font-bold rounded-lg hover:bg-accent-dark transition-colors disabled:opacity-50">
        {loading ? "Sending..." : "Send Message"}
      </button>
    </form>
  );
}
