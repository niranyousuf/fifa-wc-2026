"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Award, Calendar, ChevronRight, Globe2, Trophy, Tv } from "lucide-react";
import { ClubBadge } from "@/components/home/ClubBadge";
import { LocalKickoffDate, LocalKickoffTime } from "@/components/LocalKickoffDateTime";
import { Badge } from "@/components/ui/badge";
import { Pagination } from "@/components/ui/Pagination";

const PAGE_SIZE = 10;

export function ClubFootballHub({
  competitions = [],
  activeTournament = null,
  anyRateLimited = false,
}) {
  const [page, setPage] = useState(1);

  const uefaComps = useMemo(
    () => competitions.filter((c) => c.category === "uefa"),
    [competitions],
  );
  const top5Comps = useMemo(
    () => competitions.filter((c) => c.category === "top5"),
    [competitions],
  );
  const cupComps = useMemo(
    () => competitions.filter((c) => c.category === "cups"),
    [competitions],
  );

  const allUpcomingMatches = useMemo(() => {
    const list = [];
    for (const comp of competitions) {
      for (const fixture of comp.fixtures ?? []) {
        if (fixture.fixture?.status?.short !== "FT") {
          list.push({ comp, fixture });
        }
      }
    }
    return list.sort((a, b) => {
      const dateA = a.fixture.fixture?.date ?? "9999-12-31";
      const dateB = b.fixture.fixture?.date ?? "9999-12-31";
      return String(dateA).localeCompare(String(dateB));
    });
  }, [competitions]);

  const totalPages = Math.max(1, Math.ceil(allUpcomingMatches.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageItems = allUpcomingMatches.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE,
  );

  return (
    <div className="space-y-8">
      <TournamentSpotlightBanner activeTournament={activeTournament} />

      <section className="space-y-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-wc-accent">
            Competitions
          </p>
          <h1 className="font-display text-3xl tracking-wide sm:text-4xl">
            Top 5 Leagues, Cups &amp; UEFA
          </h1>
          <p className="mt-1 text-sm text-[hsl(var(--muted-foreground))]">
            Select any tournament to view its full schedule, results, and standings table.
          </p>
        </div>

        {anyRateLimited && (
          <p className="rounded-lg border border-wc-accent/40 bg-wc-accent/10 px-4 py-2.5 text-xs text-[hsl(var(--foreground))]">
            Zafronix API rate limit reached — showing cached club data where available.
          </p>
        )}

        <div className="space-y-3 rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-4">
          <div className="space-y-2">
            <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[hsl(var(--muted-foreground))]">
              <Tv className="h-3.5 w-3.5 text-wc-accent" />
              UEFA Competitions
            </p>
            <div className="flex flex-wrap gap-2">
              {uefaComps.map((comp) => (
                <CompetitionLinkPill key={comp.id} comp={comp} />
              ))}
            </div>
          </div>

          <div className="space-y-2 border-t border-[hsl(var(--border))]/60 pt-3">
            <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[hsl(var(--muted-foreground))]">
              <Globe2 className="h-3.5 w-3.5 text-wc-accent" />
              World Top 5 Leagues
            </p>
            <div className="flex flex-wrap gap-2">
              {top5Comps.map((comp) => (
                <CompetitionLinkPill key={comp.id} comp={comp} />
              ))}
            </div>
          </div>

          <div className="space-y-2 border-t border-[hsl(var(--border))]/60 pt-3">
            <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[hsl(var(--muted-foreground))]">
              <Award className="h-3.5 w-3.5 text-wc-accent" />
              Domestic Cups (Top 5 Countries)
            </p>
            <div className="flex flex-wrap gap-2">
              {cupComps.map((comp) => (
                <CompetitionLinkPill key={comp.id} comp={comp} />
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.2em] text-wc-accent">
              <Calendar className="h-3.5 w-3.5" />
              Match Schedule
            </p>
            <h2 className="font-display text-2xl tracking-wide sm:text-3xl">
              Upcoming Matches ({allUpcomingMatches.length})
            </h2>
          </div>
        </div>

        {pageItems.length ? (
          <div className="space-y-3">
            {pageItems.map(({ comp, fixture }, idx) => {
              const isLive = fixture.fixture?.status?.short === "LIVE";
              const kickoff = fixture.fixture?.date;
              const matchHref = `/club/match/${comp.id}/${encodeURIComponent(fixture.fixture?.id ?? "")}`;

              return (
                <Link
                  key={`${comp.id}-${fixture.fixture?.id ?? idx}`}
                  href={matchHref}
                  className="block rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-4 transition-colors hover:border-[hsl(var(--accent))]"
                >
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[hsl(var(--muted-foreground))]">
                    <div className="flex items-center gap-2">
                      <Badge variant="outline">{comp.shortName}</Badge>
                      <span className="truncate">{fixture.league?.round}</span>
                    </div>
                    <span className="shrink-0 whitespace-nowrap font-medium">
                      {isLive ? (
                        <span className="font-semibold text-emerald-500">LIVE</span>
                      ) : kickoff ? (
                        <>
                          <LocalKickoffDate date={kickoff} /> ·{" "}
                          <LocalKickoffTime date={kickoff} />
                        </>
                      ) : (
                        "TBD"
                      )}
                    </span>
                  </div>

                  <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <ClubBadge
                        name={fixture.teams?.home?.name}
                        logo={fixture.teams?.home?.logo}
                      />
                      <span className="truncate text-sm font-medium sm:text-base">
                        {fixture.teams?.home?.name}
                      </span>
                    </div>

                    <div className="text-center">
                      {isLive ? (
                        <span className="rounded-md bg-[hsl(var(--muted))] px-2.5 py-1 font-display text-lg tabular-nums">
                          {fixture.goals?.home ?? 0} - {fixture.goals?.away ?? 0}
                        </span>
                      ) : (
                        <span className="rounded-md bg-[hsl(var(--muted))]/60 px-2.5 py-1 text-xs font-semibold text-[hsl(var(--muted-foreground))]">
                          VS
                        </span>
                      )}
                    </div>

                    <div className="flex min-w-0 items-center justify-end gap-2.5">
                      <span className="truncate text-right text-sm font-medium sm:text-base">
                        {fixture.teams?.away?.name}
                      </span>
                      <ClubBadge
                        name={fixture.teams?.away?.name}
                        logo={fixture.teams?.away?.logo}
                      />
                    </div>
                  </div>
                </Link>
              );
            })}

            <Pagination
              page={safePage}
              totalItems={allUpcomingMatches.length}
              pageSize={PAGE_SIZE}
              onPageChange={setPage}
            />
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-[hsl(var(--border))] p-8 text-center text-sm text-[hsl(var(--muted-foreground))]">
            No upcoming matches scheduled right now. Click any competition above to browse recent results and standings.
          </div>
        )}
      </section>
    </div>
  );
}

function CompetitionLinkPill({ comp }) {
  return (
    <Link
      href={`/competition/${comp.id}`}
      className="group inline-flex items-center gap-2.5 rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--background))] px-3.5 py-2 text-sm font-medium text-[hsl(var(--foreground))] transition-colors hover:border-[hsl(var(--accent))] hover:text-wc-accent"
    >
      {comp.logo && (
        <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-white/90 p-0.5 shadow-xs dark:bg-white">
          <img
            src={comp.logo}
            alt={comp.shortName}
            className="h-5 w-5 object-contain"
          />
        </span>
      )}
      <span>{comp.shortName}</span>
      <ChevronRight className="h-4 w-4 text-[hsl(var(--muted-foreground))] transition-transform group-hover:translate-x-0.5 group-hover:text-wc-accent" />
    </Link>
  );
}

function TournamentSpotlightBanner({ activeTournament }) {
  if (!activeTournament) return null;

  return (
    <section className="rounded-xl border border-wc-accent/50 bg-gradient-to-r from-wc-accent/15 via-[hsl(var(--card))] to-[hsl(var(--card))] p-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.2em] text-wc-accent">
            <Trophy className="h-3.5 w-3.5" />
            Major Tournament Live
          </p>
          <h2 className="font-display text-2xl tracking-wide sm:text-3xl">
            {activeTournament.title}
          </h2>
          <p className="text-sm text-[hsl(var(--muted-foreground))]">
            {activeTournament.subtitle}
          </p>
        </div>
        <Link
          href={activeTournament.href}
          className="inline-flex shrink-0 items-center justify-center rounded-lg bg-[hsl(var(--accent))] px-4 py-2.5 text-sm font-semibold text-[hsl(var(--accent-foreground))] transition-opacity hover:opacity-90"
        >
          {activeTournament.ctaLabel}
        </Link>
      </div>
    </section>
  );
}
