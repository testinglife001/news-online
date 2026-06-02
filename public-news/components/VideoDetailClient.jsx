"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import VideoPlayer from "@/components/ui/VideoPlayer";

const API = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:5000";

export default function VideoDetailClient({ video, related, slug }) {
  const [comments, setComments] = useState([]);
  const [commentForm, setCommentForm] = useState({ author: "", text: "" });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetch(`${API}/api/comments/article/${slug}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.success) setComments(data.data);
      })
      .catch(() => {});
  }, [slug]);

  const submitComment = async (e) => {
    e.preventDefault();
    if (!commentForm.text.trim()) return;
    setSubmitting(true);
    try {
      const res = await fetch(`${API}/api/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ articleSlug: slug, author: commentForm.author || "Reader", text: commentForm.text }),
      });
      const data = await res.json();
      if (data.success) {
        setCommentForm({ author: "", text: "" });
      }
    } catch (_) {}
    setSubmitting(false);
  };

  const heroImage = video.heroImage?.cloudinary_secure_url || video.heroImage?.url || video.og_image || "";

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Main */}
        <div className="lg:col-span-2 space-y-6">
          <VideoPlayer video={video} />

          <div>
            <h1 className="font-serif text-2xl md:text-3xl font-bold text-ink leading-tight">{video.title}</h1>
            {video.summary && (
              <p className="text-muted text-sm mt-2 leading-relaxed">{video.summary}</p>
            )}
            <div className="flex items-center gap-3 mt-3 text-xs text-muted">
              {video.author?.name && (
                <span>By {video.author.name}</span>
              )}
              <span>{new Date(video.publishedAt || video.createdAt).toLocaleDateString()}</span>
              {video.readingTime && <span>{video.readingTime} min read</span>}
              <span className="uppercase tracking-wider font-bold text-accent">{video.kind}</span>
            </div>
          </div>

          {video.body && (
            <div
              className="prose prose-sm max-w-none text-ink leading-relaxed"
              dangerouslySetInnerHTML={{ __html: video.body }}
            />
          )}

          {/* Comments */}
          <div className="border-t border-line pt-6">
            <h2 className="font-bold text-lg mb-4">Comments</h2>

            <form onSubmit={submitComment} className="space-y-3 mb-8">
              <input
                type="text"
                value={commentForm.author}
                onChange={(e) => setCommentForm({ ...commentForm, author: e.target.value })}
                placeholder="Your name (optional)"
                className="w-full px-4 py-2 border border-line rounded-lg text-sm focus:outline-none focus:border-accent"
              />
              <textarea
                value={commentForm.text}
                onChange={(e) => setCommentForm({ ...commentForm, text: e.target.value })}
                placeholder="Write a comment..."
                rows={3}
                required
                className="w-full px-4 py-2 border border-line rounded-lg text-sm focus:outline-none focus:border-accent resize-none"
              />
              <button
                type="submit"
                disabled={submitting || !commentForm.text.trim()}
                className="px-5 py-2 bg-accent text-white text-sm font-bold rounded-lg hover:bg-accent-dark transition-colors disabled:opacity-50"
              >
                {submitting ? "Posting..." : "Post Comment"}
              </button>
            </form>

            {comments.length === 0 ? (
              <p className="text-muted text-sm">No comments yet. Be the first!</p>
            ) : (
              <div className="space-y-4">
                {comments.map((c) => (
                  <div key={c._id} className="border-b border-line pb-4">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-bold text-sm text-ink">{c.author || "Reader"}</span>
                      <span className="text-xs text-muted">{new Date(c.createdAt).toLocaleDateString()}</span>
                    </div>
                    <p className="text-sm text-ink/80">{c.text}</p>
                    {c.replies?.map((r) => (
                      <div key={r._id} className="ml-6 mt-2 pl-3 border-l-2 border-line">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="font-bold text-xs text-ink">{r.author || "Reader"}</span>
                          <span className="text-xs text-muted">{new Date(r.createdAt).toLocaleDateString()}</span>
                        </div>
                        <p className="text-sm text-ink/70">{r.text}</p>
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Related sidebar */}
        <aside className="space-y-4">
          <h2 className="font-bold text-lg border-b border-line pb-2">Up Next</h2>
          {related.map((v) => {
            const thumb = v.heroImage?.cloudinary_secure_url || v.heroImage?.url || v.og_image || "";
            return (
              <Link
                key={v._id}
                href={`/videos/${v.slug}`}
                className="flex gap-3 group"
              >
                <div className="w-24 h-16 bg-soft rounded flex-shrink-0 overflow-hidden">
                  {thumb ? (
                    <img src={thumb} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-muted text-xs">Video</div>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="text-sm font-bold text-ink group-hover:text-accent transition-colors line-clamp-2">{v.title}</h3>
                  <p className="text-xs text-muted mt-0.5">{v.readingTime ? `${v.readingTime} min` : v.kind}</p>
                </div>
              </Link>
            );
          })}
        </aside>
      </div>
    </div>
  );
}
