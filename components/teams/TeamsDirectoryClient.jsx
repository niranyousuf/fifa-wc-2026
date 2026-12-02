"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Globe2, Search, Shield } from "lucide-react";
import { ClubFavoriteStar } from "@/components/club/ClubFavoriteStar";
import { ClubBadge } from "@/components/home/ClubBadge";
import { TeamSearchBar } from "@/components/TeamSearchBar";
import { TeamsRankedList } from "@/components/TeamsRankedList";
import { Badge } from "@/components/ui/badge";
import { Pagination } from "@/components/ui/Pagination";
import { cn } from "@/lib/utils";

const CLUBS_PAGE_SIZE = 24;

export function TeamsDirectoryClient({
  clubs = [],
  leagues = [],
  countries = [],
  rankingsUpdated,
}) {
  const [activeTab, setActiveTab] = useState(clubs.length ? "club" : "country");
  const [query, setQuery] = useState("");
  const [leagueFilter, setLeagueFilter] = useState("all");
  const [page, setPage] = useState(1);

  useEffect(() => {
    setPage(1);
  }, [query, leagueFilter]);

  const filteredClubs = useMemo(() => {
    const q = query.trim().toLowerCase();
    return clubs.filter((club) => {
      if (
        leagueFilter !== "all" &&
        !club.competitions.some((c) => c.id === leagueFilter)
      ) {
        return false;
      }
      if (q && !club.name.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [clubs, leagueFilter, query]);

  const pageClubs = filteredClubs.slice(
    (page - 1) * CLUBS_PAGE_SIZE,
    page * CLUBS_PAGE_SIZE,
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <section className="space-y-2">
          <p className="text-sm uppercase tracking-[0.2em] text-wc-accent">
            Teams
          </p>
          <h1 className="font-display text-3xl tracking-wide sm:text-4xl">
            {activeTab === "club" ? "Club Teams" : "World Cup 2026 Squads"}
          </h1>
          <p className="max-w-2xl text-sm text-[hsl(var(--muted-foreground))]">
            {activeTab === "club"
              ? "Browse clubs across the Top 5 Leagues, Domestic Cups, and UEFA competitions."
              : "Every nation at FIFA World Cup 2026, ordered by FIFA men's world ranking."}
          </p>
        </section>

        <div className="inline-flex w-fit rounded-lg border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-1">
          <button
            type="button"
            onClick={() => setActiveTab("club")}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-sm font-medium transition-colors",
              activeTab === "club"
                ? "bg-[hsl(var(--accent))] text-[hsl(var(--accent-foreground))]"
                : "text-[hsl(var(--muted-foreground))] hover:text-[hsl(var(--foreground))]",
            )}
          >
            <Shield className="h-4 w-4" />
            Club ({clubs.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("country")}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-sm font-medium transition-colors",
              activeTab === "country"
                ? "bg-[hsl(var(--accent))] text-[hsl(var(--accent-foreground))]"
                : "text-[hsl(var(--muted-foreground))] hover:text-[hsl(var(--foreground))]",
            )}
          >
            <Globe2 className="h-4 w-4" />
            Country ({countries.length})
          </button>
        </div>
      </div>

      {activeTab === "club" ? (
        <div className="space-y-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative w-full sm:max-w-xs">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[hsl(var(--muted-foreground))]" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search clubs..."
                className="w-full rounded-lg border border-[hsl(var(--border))] bg-[hsl(var(--card))] py-2 pl-9 pr-3 text-sm text-[hsl(var(--foreground))] placeholder:text-[hsl(var(--muted-foreground))] focus:border-[hsl(var(--accent))] focus:outline-none"
              />
            </div>

            {leagues.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setLeagueFilter("all")}
                  className={cn(
                    "rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors",
                    leagueFilter === "all"
                      ? "border-[hsl(var(--accent))] bg-[hsl(var(--accent))] text-[hsl(var(--accent-foreground))]"
                      : "border-[hsl(var(--border))] bg-[hsl(var(--card))] text-[hsl(var(--muted-foreground))] hover:text-[hsl(var(--foreground))]",
                  )}
                >
                  All Leagues
                </button>
                {leagues.map((l) => (
                  <button
                    key={l.id}
                    type="button"
                    onClick={() => setLeagueFilter(l.id)}
                    className={cn(
                      "rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors",
                      leagueFilter === l.id
                        ? "border-[hsl(var(--accent))] bg-[hsl(var(--accent))] text-[hsl(var(--accent-foreground))]"
                        : "border-[hsl(var(--border))] bg-[hsl(var(--card))] text-[hsl(var(--muted-foreground))] hover:text-[hsl(var(--foreground))]",
                    )}
                  >
                    {l.shortName}
                  </button>
                ))}
              </div>
            )}
          </div>

          {pageClubs.length ? (
            <div className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {pageClubs.map((club) => (
                  <Link
                    key={club.slug}
                    href={`/club/team/${club.slug}`}
                    className="group flex items-center justify-between gap-3 rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-4 transition-colors hover:border-[hsl(var(--accent))]"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <ClubFavoriteStar
                        clubSlug={club.slug}
                        clubName={club.name}
                        size="sm"
                      />
                      <ClubBadge name={club.name} logo={club.logo} size="md" />
                      <span className="truncate font-medium group-hover:text-wc-accent">
                        {club.name}
                      </span>
                    </div>
                    <div className="flex shrink-0 flex-wrap justify-end gap-1">
                      {club.competitions.slice(0, 2).map((c) => (
                        <Badge key={c.id} variant="outline" className="text-[10px]">
                          {c.shortName}
                        </Badge>
                      ))}
                    </div>
                  </Link>
                ))}
              </div>

              <Pagination
                page={page}
                totalItems={filteredClubs.length}
                pageSize={CLUBS_PAGE_SIZE}
                onPageChange={setPage}
              />
            </div>
          ) : (
            <p className="rounded-xl border border-dashed border-[hsl(var(--border))] p-8 text-center text-sm text-[hsl(var(--muted-foreground))]">
              No clubs match your filter.
            </p>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <TeamSearchBar className="mt-2 mb-2" />
          {countries.length ? (
            <TeamsRankedList teams={countries} rankingsUpdated={rankingsUpdated} />
          ) : (
            <p className="rounded-xl border border-dashed border-[hsl(var(--border))] p-8 text-center text-[hsl(var(--muted-foreground))]">
              Country list is not available right now.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
