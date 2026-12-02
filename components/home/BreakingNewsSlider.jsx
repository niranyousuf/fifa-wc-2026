"use client";

import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, ExternalLink, Flame } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

function formatSlideTime(isoString) {
  if (!isoString) return "";
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function BreakingNewsSlider({ articles = [] }) {
  const slides = articles.slice(0, 6);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (slides.length <= 1 || paused) return undefined;
    const timer = setInterval(() => {
      setIndex((prev) => (prev + 1) % slides.length);
    }, 5500);
    return () => clearInterval(timer);
  }, [slides.length, paused]);

  if (!slides.length) return null;

  const current = slides[index] ?? slides[0];
  const prevSlide = () =>
    setIndex((prev) => (prev - 1 + slides.length) % slides.length);
  const nextSlide = () => setIndex((prev) => (prev + 1) % slides.length);

  return (
    <section
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className="relative overflow-hidden rounded-2xl border border-[hsl(var(--border))] bg-[hsl(var(--card))]"
      aria-label="Breaking football news"
    >
      <div className="grid md:grid-cols-[1.2fr_1fr]">
        <div className="flex flex-col justify-between gap-4 p-5 sm:p-7">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/15 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-rose-400">
                <Flame className="h-3.5 w-3.5" />
                Breaking News
              </span>
              <Badge variant="outline">{current.source}</Badge>
              {current.publishedAt && (
                <span className="text-xs text-[hsl(var(--muted-foreground))]">
                  {formatSlideTime(current.publishedAt)}
                </span>
              )}
            </div>

            <a
              href={current.url}
              target="_blank"
              rel="noopener noreferrer"
              className="group block space-y-2"
            >
              <h2 className="font-display text-xl leading-snug tracking-wide transition-colors group-hover:text-wc-accent sm:text-2xl md:text-3xl">
                {current.title}
              </h2>
              {current.summary && (
                <p className="line-clamp-2 text-sm text-[hsl(var(--muted-foreground))]">
                  {current.summary}
                </p>
              )}
            </a>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <a
              href={current.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-wc-accent hover:underline sm:text-sm"
            >
              Read full story
              <ExternalLink className="h-3.5 w-3.5" />
            </a>

            {slides.length > 1 && (
              <div className="flex items-center gap-2">
                <div className="flex items-center gap-1.5">
                  {slides.map((s, i) => (
                    <button
                      key={s.id}
                      type="button"
                      aria-label={`Slide ${i + 1}`}
                      onClick={() => setIndex(i)}
                      className={cn(
                        "h-1.5 rounded-full transition-all",
                        i === index
                          ? "w-5 bg-wc-accent"
                          : "w-1.5 bg-[hsl(var(--muted-foreground))]/40 hover:bg-[hsl(var(--muted-foreground))]",
                      )}
                    />
                  ))}
                </div>
                <div className="ml-1 flex items-center gap-1">
                  <button
                    type="button"
                    aria-label="Previous breaking news"
                    onClick={prevSlide}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[hsl(var(--border))] bg-[hsl(var(--background))] text-[hsl(var(--foreground))] transition-colors hover:bg-[hsl(var(--muted))]"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    aria-label="Next breaking news"
                    onClick={nextSlide}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[hsl(var(--border))] bg-[hsl(var(--background))] text-[hsl(var(--foreground))] transition-colors hover:bg-[hsl(var(--muted))]"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        <a
          href={current.url}
          target="_blank"
          rel="noopener noreferrer"
          className="relative hidden min-h-[220px] overflow-hidden bg-[hsl(var(--muted))] md:block"
        >
          {current.image ? (
            <img
              src={current.image}
              alt={current.title}
              className="h-full w-full object-cover transition-transform duration-500 hover:scale-[1.03]"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-xs text-[hsl(var(--muted-foreground))]">
              {current.source}
            </div>
          )}
        </a>
      </div>
    </section>
  );
}
