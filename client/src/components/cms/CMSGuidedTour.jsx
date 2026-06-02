import { useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Pause, Play, X } from "lucide-react";

const AUTOPLAY_MS = 4500;

export default function CMSGuidedTour({
  tourKey,
  slides = [],
  open,
  onClose,
}) {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(true);
  const storageKey = useMemo(() => `cmsTourSeen.${tourKey}`, [tourKey]);

  useEffect(() => {
    if (open) {
      setIndex(0);
      setPlaying(true);
    }
  }, [open]);

  useEffect(() => {
    if (!open || !playing || slides.length <= 1) return undefined;
    const timer = setInterval(() => {
      setIndex((prev) => (prev + 1) % slides.length);
    }, AUTOPLAY_MS);
    return () => clearInterval(timer);
  }, [open, playing, slides.length]);

  if (!open || !slides.length) return null;

  const active = slides[index];

  const close = (remember = false) => {
    if (remember) localStorage.setItem(storageKey, "true");
    onClose?.();
  };

  const next = () => setIndex((prev) => (prev + 1) % slides.length);
  const prev = () => setIndex((current) => (current - 1 + slides.length) % slides.length);

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-md">
      <div className="relative w-full max-w-4xl overflow-hidden rounded-3xl border border-white/20 bg-white shadow-2xl">
        <button
          type="button"
          onClick={() => close(false)}
          className="absolute right-4 top-4 z-10 rounded-full bg-white/90 p-2 text-slate-600 shadow hover:text-slate-950"
          aria-label="Close tour"
        >
          <X size={18} />
        </button>

        <div className="grid md:grid-cols-[1.05fr_0.95fr]">
          <div className={`relative min-h-[360px] bg-gradient-to-br ${active.accent || "from-slate-900 to-slate-700"} p-8 text-white`}>
            <div className="absolute inset-0 opacity-20">
              <div className="absolute left-8 top-10 h-24 w-24 rounded-full border border-white/50" />
              <div className="absolute bottom-12 right-10 h-40 w-40 rounded-full border border-white/40" />
              <div className="absolute left-1/3 top-1/2 h-16 w-48 -rotate-12 rounded-full bg-white/20 blur-xl" />
            </div>
            <div className="relative flex h-full min-h-[300px] flex-col justify-between">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.28em] text-white/70">CMS Guide</p>
                <div className="mt-8 rounded-3xl border border-white/25 bg-white/10 p-5 shadow-2xl backdrop-blur">
                  <div className="h-36 rounded-2xl border border-white/20 bg-white/15 p-4">
                    <div className="mb-4 h-3 w-28 rounded-full bg-white/50" />
                    <div className="grid grid-cols-3 gap-3">
                      <div className="h-20 rounded-xl bg-white/25" />
                      <div className="h-20 rounded-xl bg-white/35" />
                      <div className="h-20 rounded-xl bg-white/20" />
                    </div>
                  </div>
                  <p className="mt-4 text-2xl font-black">{active.imageLabel}</p>
                </div>
              </div>
              <div className="mt-6 h-1 overflow-hidden rounded-full bg-white/20">
                <div
                  className="h-full rounded-full bg-white transition-all duration-500"
                  style={{ width: `${((index + 1) / slides.length) * 100}%` }}
                />
              </div>
            </div>
          </div>

          <div className="flex min-h-[360px] flex-col justify-between p-8">
            <div>
              <p className="text-sm font-bold text-slate-500">
                Step {index + 1} of {slides.length}
              </p>
              <h2 className="mt-4 text-3xl font-black tracking-tight text-slate-950">{active.title}</h2>
              <p className="mt-4 text-base leading-7 text-slate-600">{active.description}</p>
            </div>

            <div className="mt-8 space-y-5">
              <div className="flex flex-wrap gap-2">
                {slides.map((slide, slideIndex) => (
                  <button
                    key={slide.title}
                    type="button"
                    onClick={() => setIndex(slideIndex)}
                    className={[
                      "h-2.5 rounded-full transition-all",
                      slideIndex === index ? "w-9 bg-slate-950" : "w-2.5 bg-slate-300 hover:bg-slate-500",
                    ].join(" ")}
                    aria-label={`Go to slide ${slideIndex + 1}`}
                  />
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={prev}
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <ChevronLeft size={16} />
                    Back
                  </button>
                  <button
                    type="button"
                    onClick={next}
                    className="inline-flex items-center gap-2 rounded-xl bg-slate-950 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
                  >
                    Next
                    <ChevronRight size={16} />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setPlaying((prevState) => !prevState)}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-white"
                >
                  {playing ? <Pause size={15} /> : <Play size={15} />}
                  {playing ? "Pause" : "Play"}
                </button>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4">
                <button
                  type="button"
                  onClick={() => close(true)}
                  className="text-sm font-semibold text-slate-500 hover:text-slate-950"
                >
                  Do not show again
                </button>
                <button
                  type="button"
                  onClick={() => close(false)}
                  className="text-sm font-semibold text-slate-950 underline decoration-slate-300 underline-offset-4 hover:decoration-slate-950"
                >
                  Close guide
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
