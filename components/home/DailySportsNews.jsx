"use client";

import { useMemo, useState } from "react";
import { ExternalLink, Newspaper } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const SOURCES = ["All", "ESPN FC", "BBC Sport", "Sky Sports"];

function formatNewsTime(isoString) {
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

export function DailySportsNews({ articles = [], variant = "grid" }) {
  const [sourceFilter, setSourceFilter] = useState("All");

  const filtered = useMemo(() => {
    if (sourceFilter === "All") return articles;
    return articles.filter((a) => a.source === sourceFilter);
  }, [articles, sourceFilter]);

  if (!articles.length) return null;

  if (variant === "sidebar") {
    return (
      <aside className="space-y-4 rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-4 sm:p-5">
        <div className="space-y-3">
          <div>
            <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.2em] text-wc-accent">
              <Newspaper className="h-3.5 w-3.5" />
              Daily Briefing
            </p>
            <h2 className="font-display text-2xl tracking-wide">
              Sports News
            </h2>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {SOURCES.map((src) => (
              <button
                key={src}
                type="button"
                onClick={() => setSourceFilter(src)}
                className={cn(
                  "rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors",
                  sourceFilter === src
                    ? "border-[hsl(var(--accent))] bg-[hsl(var(--accent))] text-[hsl(var(--accent-foreground))]"
                    : "border-[hsl(var(--border))] bg-[hsl(var(--background))] text-[hsl(var(--muted-foreground))] hover:text-[hsl(var(--foreground))]",
                )}
              >
                {src}
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          {filtered.slice(0, 8).map((item) => (
            <a
              key={item.id}
              href={item.url}
              target="_blank"
              rel="noopener noreferrer"
              className="group block overflow-hidden rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--background))] transition-colors hover:border-[hsl(var(--accent))]"
            >
              {item.image && (
                <div className="aspect-video w-full overflow-hidden bg-[hsl(var(--muted))]">
                  <img
                    src={item.image}
                    alt={item.title}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.01]"
                  />
                </div>
              )}
              <div className="space-y-1.5 p-3.5">
                <div className="flex items-center justify-between gap-2 text-[11px] text-[hsl(var(--muted-foreground))]">
                  <span className="font-semibold uppercase tracking-wide text-wc-accent">
                    {item.source}
                  </span>
                  {item.publishedAt && (
                    <span className="shrink-0">{formatNewsTime(item.publishedAt)}</span>
                  )}
                </div>
                <h3 className="line-clamp-2 text-sm font-semibold leading-snug group-hover:text-wc-accent">
                  {item.title}
                </h3>
                {item.summary && (
                  <p className="line-clamp-2 text-xs text-[hsl(var(--muted-foreground))]">
                    {item.summary}
                  </p>
                )}
              </div>
            </a>
          ))}
        </div>
      </aside>
    );
  }

  const lead = filtered[0] ?? null;
  const rest = filtered.slice(1, 7);

  return (
    <section className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.2em] text-wc-accent">
            <Newspaper className="h-3.5 w-3.5" />
            Daily Football Briefing
          </p>
          <h2 className="font-display text-2xl tracking-wide sm:text-3xl">
            Popular Sports News
          </h2>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {SOURCES.map((src) => (
            <button
              key={src}
              type="button"
              onClick={() => setSourceFilter(src)}
              className={cn(
                "rounded-lg border px-3 py-1 text-xs font-medium transition-colors",
                sourceFilter === src
                  ? "border-[hsl(var(--accent))] bg-[hsl(var(--accent))] text-[hsl(var(--accent-foreground))]"
                  : "border-[hsl(var(--border))] bg-[hsl(var(--card))] text-[hsl(var(--muted-foreground))] hover:text-[hsl(var(--foreground))]",
              )}
            >
              {src}
            </button>
          ))}
        </div>
      </div>

      {lead && (
        <a
          href={lead.url}
          target="_blank"
          rel="noopener noreferrer"
          className="group grid overflow-hidden rounded-2xl border border-[hsl(var(--border))] bg-[hsl(var(--card))] transition-colors hover:border-[hsl(var(--accent))] md:grid-cols-[1.15fr_1fr]"
        >
          {lead.image && (
            <div className="aspect-video w-full overflow-hidden bg-[hsl(var(--muted))] md:aspect-auto md:min-h-[240px]">
              <img
                src={lead.image}
                alt={lead.title}
                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.01]"
              />
            </div>
          )}
          <div className="flex flex-col justify-between gap-3 p-5 sm:p-6">
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <Badge variant="outline">{lead.source}</Badge>
                {lead.publishedAt && (
                  <span className="text-xs text-[hsl(var(--muted-foreground))]">
                    {formatNewsTime(lead.publishedAt)}
                  </span>
                )}
              </div>
              <h3 className="font-display text-xl leading-snug tracking-wide group-hover:text-wc-accent sm:text-2xl">
                {lead.title}
              </h3>
              {lead.summary && (
                <p className="line-clamp-3 text-sm text-[hsl(var(--muted-foreground))]">
                  {lead.summary}
                </p>
              )}
            </div>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-wc-accent">
              Read full story
              <ExternalLink className="h-3.5 w-3.5" />
            </span>
          </div>
        </a>
      )}

      {rest.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {rest.map((item) => (
            <a
              key={item.id}
              href={item.url}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex flex-col overflow-hidden rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--card))] transition-colors hover:border-[hsl(var(--accent))]"
            >
              {item.image && (
                <div className="aspect-video w-full overflow-hidden bg-[hsl(var(--muted))]">
                  <img
                    src={item.image}
                    alt={item.title}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.01]"
                  />
                </div>
              )}
              <div className="flex flex-1 flex-col justify-between gap-2 p-4">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-[11px] text-[hsl(var(--muted-foreground))]">
                    <span className="font-semibold text-wc-accent">{item.source}</span>
                    {item.publishedAt && <span>{formatNewsTime(item.publishedAt)}</span>}
                  </div>
                  <h4 className="line-clamp-2 text-sm font-semibold leading-snug group-hover:text-wc-accent">
                    {item.title}
                  </h4>
                  {item.summary && (
                    <p className="line-clamp-2 text-xs text-[hsl(var(--muted-foreground))]">
                      {item.summary}
                    </p>
                  )}
                </div>
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[hsl(var(--muted-foreground))] group-hover:text-wc-accent">
                  Read more <ExternalLink className="h-3 w-3" />
                </span>
              </div>
            </a>
          ))}
        </div>
      )}
    </section>
  );
}
