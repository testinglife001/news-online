"use client";

import { useState, useRef, useEffect } from "react";

function getYouTubeId(url) {
  if (!url) return null;
  const match = url.match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/
  );
  return match?.[1] || null;
}

function getVimeoId(url) {
  const match = url.match(/vimeo\.com\/(\d+)/);
  return match?.[1] || null;
}

export default function VideoPlayer({ video, onEnded, onNext, onPrev }) {
  const [ready, setReady] = useState(false);
  const [error, setError] = useState(false);
  const playerRef = useRef(null);

  useEffect(() => {
    setReady(false);
    setError(false);
  }, [video?.videoUrl]);

  if (!video) {
    return (
      <div className="aspect-video bg-soft rounded-lg flex items-center justify-center text-muted text-sm">
        Select a video to play
      </div>
    );
  }

  const youtubeId = getYouTubeId(video.videoUrl);
  const vimeoId = getVimeoId(video.videoUrl);
  const isDirectVideo =
    !youtubeId && !vimeoId && video.videoUrl?.match(/\.(mp4|webm|ogg)(\?|$)/i);

  const embedUrl = youtubeId
    ? `https://www.youtube-nocookie.com/embed/${youtubeId}?autoplay=1&rel=0`
    : vimeoId
      ? `https://player.vimeo.com/video/${vimeoId}?autoplay=1`
      : null;

  return (
    <div className="relative bg-black rounded-lg overflow-hidden">
      {embedUrl ? (
        <div className="aspect-video">
          <iframe
            ref={playerRef}
            src={embedUrl}
            title={video.title || "Video player"}
            className="w-full h-full"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            onLoad={() => setReady(true)}
            onError={() => setError(true)}
          />
          {!ready && !error && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/60">
              <div className="w-8 h-8 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            </div>
          )}
          {error && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/60 text-white text-sm">
              Failed to load video
            </div>
          )}
        </div>
      ) : isDirectVideo ? (
        <video
          ref={playerRef}
          src={video.videoUrl}
          controls
          autoPlay
          className="w-full aspect-video bg-black"
          onLoadedData={() => setReady(true)}
          onError={() => setError(true)}
          onEnded={onEnded}
        >
          Your browser does not support the video tag.
        </video>
      ) : (
        <div className="aspect-video bg-soft rounded-lg flex items-center justify-center text-muted text-sm">
          Unsupported video format
        </div>
      )}

      <div className="p-4 bg-gradient-to-t from-black/80 to-transparent absolute bottom-0 left-0 right-0 pointer-events-none">
        <p className="text-white font-bold text-lg leading-snug">{video.title}</p>
        {video.summary && (
          <p className="text-white/70 text-sm mt-1 line-clamp-2">{video.summary}</p>
        )}
      </div>

      {(onPrev || onNext) && (
        <div className="absolute top-4 right-4 flex gap-2 pointer-events-none">
          {onPrev && (
            <button
              onClick={onPrev}
              className="pointer-events-auto w-9 h-9 rounded-full bg-black/50 hover:bg-black/70 text-white flex items-center justify-center transition-colors"
              aria-label="Previous video"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
            </button>
          )}
          {onNext && (
            <button
              onClick={onNext}
              className="pointer-events-auto w-9 h-9 rounded-full bg-black/50 hover:bg-black/70 text-white flex items-center justify-center transition-colors"
              aria-label="Next video"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
