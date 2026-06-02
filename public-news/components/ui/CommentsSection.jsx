"use client";

import { useState, useEffect, useCallback } from "react";
import { useAuth } from "@/context/AuthContext";

const API = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:5000";

export default function CommentsSection({ slug, title }) {
  const { user } = useAuth();
  const [comments, setComments] = useState([]);
  const [author, setAuthor] = useState(user?.name || "");
  const [email, setEmail] = useState(user?.email || "");
  const [text, setText] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [replyTo, setReplyTo] = useState(null);
  const [replyText, setReplyText] = useState("");
  const [replySubmitting, setReplySubmitting] = useState(false);
  const [replySubmitted, setReplySubmitted] = useState(false);
  const [replyError, setReplyError] = useState("");

  useEffect(() => {
    if (user) {
      setAuthor(user.name || "");
      setEmail(user.email || "");
    }
  }, [user]);

  const fetchComments = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetch(`${API}/api/comments/article/${slug}`);
      if (res.ok) {
        const data = await res.json();
        setComments(data.data || []);
      }
    } catch {
      setError("Failed to load comments");
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    fetchComments();
  }, [fetchComments]);

  const submitComment = async (body) => {
    const res = await fetch(`${API}/api/comments`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.message || "Failed to submit comment");
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    setError("");

    try {
      await submitComment({
        articleSlug: slug,
        author: author.trim() || "Reader",
        email: email.trim(),
        text: text.trim(),
      });

      setText("");
      setSubmitted(true);
      setTimeout(() => setSubmitted(false), 3000);
      fetchComments();
    } catch (err) {
      setError(err.message || "Network error. Please try again.");
    }
  };

  const handleReplySubmit = async (e) => {
    e.preventDefault();
    if (!replyText.trim() || !replyTo) return;
    setReplyError("");

    try {
      setReplySubmitting(true);
      await submitComment({
        articleSlug: slug,
        author: author.trim() || "Reader",
        email: email.trim(),
        text: replyText.trim(),
        parent: replyTo._id,
      });

      setReplyText("");
      setReplySubmitted(true);
      setTimeout(() => setReplySubmitted(false), 3000);
      setReplyTo(null);
      fetchComments();
    } catch (err) {
      setReplyError(err.message || "Network error. Please try again.");
    } finally {
      setReplySubmitting(false);
    }
  };

  return (
    <div className="mt-10 pt-6 border-t border-line">
      <div className="flex items-baseline gap-2.5 border-b-2 border-ink pb-2.5 mb-4">
        <span className="w-1 h-4 bg-accent rounded-full shrink-0" />
        <h3 className="font-serif text-xl m-0">
          Comments ({comments.length})
        </h3>
      </div>

      <form onSubmit={handleSubmit} className="mb-6 space-y-3">
        <div className="flex gap-3">
          <input
            type="text"
            value={author}
            onChange={(e) => setAuthor(e.target.value)}
            placeholder="Your name (optional)"
            className="flex-1 px-4 py-2.5 border border-line rounded-lg text-sm text-ink placeholder:text-muted/50 bg-paper focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/10 transition-all"
          />
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email (optional)"
            className="flex-1 px-4 py-2.5 border border-line rounded-lg text-sm text-ink placeholder:text-muted/50 bg-paper focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/10 transition-all"
          />
        </div>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Share your thoughts…"
          rows={3}
          required
          className="w-full px-4 py-3 border border-line rounded-lg text-sm text-ink placeholder:text-muted/50 bg-paper focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/10 transition-all resize-none"
        />
        <div className="flex items-center justify-between mt-2">
          <p className="text-xs text-muted/60">
            Your email will not be published.
          </p>
          <button
            type="submit"
            disabled={!text.trim() || loading}
            className="px-4 py-2 bg-accent text-white text-sm font-bold rounded-lg hover:bg-accent-dark transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? "Posting..." : "Post Comment"}
          </button>
        </div>
      </form>

      {submitted && (
        <p className="text-green text-sm font-medium mb-4 animate-fade-in-up">
          Comment submitted! It will appear after moderation.
        </p>
      )}

      {error && (
        <p className="text-red text-sm font-medium mb-4">{error}</p>
      )}

      {loading && comments.length === 0 && (
        <p className="text-muted text-sm">Loading comments...</p>
      )}

      {!loading && comments.length === 0 && (
        <div className="flex flex-col items-center justify-center py-12 px-6 text-center border border-line/50 bg-soft/50 rounded-xl mb-6">
          <svg className="w-16 h-16 text-muted/30 mb-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
          </svg>
          <p className="text-muted text-sm font-medium mb-1">
            No comments yet
          </p>
          <p className="text-muted/60 text-xs">
            Be the first to share your thoughts!
          </p>
        </div>
      )}

      <div className="space-y-4">
        {comments.map((c) => (
          <div
            key={c._id}
            className="p-4 bg-soft rounded-lg border border-line"
          >
            <div className="flex items-center gap-2 mb-1">
              <span className="w-6 h-6 rounded-full bg-accent/10 text-accent text-xs font-bold flex items-center justify-center">
                {(c.author || "R").charAt(0).toUpperCase()}
              </span>
              <span className="text-sm font-bold text-ink">{c.author}</span>
              <span className="text-xs text-muted">
                {new Date(c.createdAt).toLocaleDateString()}
              </span>
              <button
                onClick={() => setReplyTo(replyTo?._id === c._id ? null : c)}
                className="ml-auto text-xs text-accent hover:text-accent-dark font-medium transition-colors"
              >
                {replyTo?._id === c._id ? "Cancel" : "Reply"}
              </button>
            </div>
            <p className="text-sm text-ink leading-relaxed">{c.text}</p>

            {replyTo?._id === c._id && (
              <form onSubmit={handleReplySubmit} className="mt-3 space-y-2">
                <p className="text-xs text-muted">
                  Replying to <span className="font-medium text-ink">{c.author}</span>
                </p>
                <textarea
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder="Write your reply…"
                  rows={2}
                  required
                  autoFocus
                  className="w-full px-3 py-2 border border-line rounded-lg text-sm text-ink placeholder:text-muted/50 bg-paper focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/10 transition-all resize-none"
                />
                <div className="flex items-center justify-between">
                  <p className="text-xs text-muted/60">
                    {email && `${email} — `}Your email will not be published.
                  </p>
                  <button
                    type="submit"
                    disabled={!replyText.trim() || replySubmitting}
                    className="px-3 py-1.5 bg-accent text-white text-xs font-bold rounded-lg hover:bg-accent-dark transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {replySubmitting ? "Posting..." : "Post Reply"}
                  </button>
                </div>
              </form>
            )}

            {replyTo?._id === c._id && replySubmitted && (
              <p className="text-green text-xs font-medium mt-2 animate-fade-in-up">
                Reply submitted! It will appear after moderation.
              </p>
            )}

            {replyTo?._id === c._id && replyError && (
              <p className="text-red text-xs font-medium mt-2">{replyError}</p>
            )}

            {c.replies && c.replies.length > 0 && (
              <div className="ml-6 mt-3 space-y-3 border-l-2 border-line pl-4">
                {c.replies.map((r) => (
                  <div key={r._id}>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="w-5 h-5 rounded-full bg-accent/10 text-accent text-xs font-bold flex items-center justify-center">
                        {(r.author || "R").charAt(0).toUpperCase()}
                      </span>
                      <span className="text-xs font-bold text-ink">
                        {r.author}
                      </span>
                      <span className="text-xs text-muted">
                        {new Date(r.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                    <p className="text-sm text-ink leading-relaxed">{r.text}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
