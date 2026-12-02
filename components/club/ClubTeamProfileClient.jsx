"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Calendar, Trophy } from "lucide-react";
import { ClubFavoriteStar } from "@/components/club/ClubFavoriteStar";
import { ClubBadge } from "@/components/home/ClubBadge";
import { LocalKickoffDate, LocalKickoffTime } from "@/components/LocalKickoffDateTime";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Pagination } from "@/components/ui/Pagination";
import { cn } from "@/lib/utils";

const TEAM_MATCH_PAGE_SIZE = 10;

export function ClubTeamProfileClient({ profile }) {
  const [compFilter, setCompFilter] = useState("all");
  const [upcomingPage, setUpcomingPage] = useState(1);
  const [resultsPage, setResultsPage] = useState(1);

  useEffect(() => {
    setUpcomingPage(1);
    setResultsPage(1);
  }, [compFilter]);

  const filteredUpcoming = useMemo(() => {
    if (compFilter === "all") return profile.upcoming;
    return profile.upcoming.filter((item) => item.comp.id === compFilter);
  }, [profile.upcoming, compFilter]);

  const filteredResults = useMemo(() => {
    if (compFilter === "all") return profile.results;
    return profile.results.filter((item) => item.comp.id === compFilter);
  }, [profile.results, compFilter]);

  return (
    <div className="space-y-8">
      <Link
        href="/"
        className="inline-flex items-center gap-2 text-sm text-[hsl(var(--muted-foreground))] hover:text-[hsl(var(--foreground))]"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Club Hub
      </Link>

      <section className="rounded-2xl border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-5 sm:p-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <ClubBadge name={profile.name} logo={profile.logo} size="lg" />
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-wc-accent">
                Club Profile
              </p>
              <div className="flex items-center gap-2">
                <h1 className="font-display text-3xl tracking-wide sm:text-4xl">
                  {profile.name}
                </h1>
                <ClubFavoriteStar
                  clubSlug={profile.slug}
                  clubName={profile.name}
                />
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {profile.competitions.map((c) => (
              <Badge key={c.id} variant="outline">
                {c.shortName}
              </Badge>
            ))}
          </div>
        </div>
      </section>

      {profile.competitions.some((c) => c.standingRow) && (
        <section className="space-y-3">
          <h2 className="flex items-center gap-2 font-display text-2xl tracking-wide">
            <Trophy className="h-5 w-5 text-wc-accent" />
            League Standings
          </h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {profile.competitions
              .filter((c) => c.standingRow)
              .map((c) => {
                const row = c.standingRow;
                return (
                  <Card key={c.id}>
                    <CardHeader className="pb-2">
                      <CardTitle className="flex items-center justify-between text-base">
                        <span>{c.name}</span>
                        <span className="rounded-md bg-wc-accent/15 px-2.5 py-0.5 text-sm font-bold text-wc-accent">
                          #{row.rank}
                        </span>
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="flex flex-wrap items-center justify-between gap-2 text-sm text-[hsl(var(--muted-foreground))]">
                      <span>
                        P {row.all.played} · W {row.all.win} · D {row.all.draw} · L{" "}
                        {row.all.lose}
                      </span>
                      <span className="font-semibold text-[hsl(var(--foreground))]">
                        GD {row.goalsDiff > 0 ? `+${row.goalsDiff}` : row.goalsDiff} ·{" "}
                        {row.points} pts
                      </span>
                    </CardContent>
                  </Card>
                );
              })}
          </div>
        </section>
      )}

      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="flex items-center gap-2 font-display text-2xl tracking-wide">
            <Calendar className="h-5 w-5 text-wc-accent" />
            Matches Across Competitions
          </h2>

          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setCompFilter("all")}
              className={cn(
                "rounded-lg border px-3 py-1 text-xs font-medium transition-colors",
                compFilter === "all"
                  ? "border-[hsl(var(--accent))] bg-[hsl(var(--accent))] text-[hsl(var(--accent-foreground))]"
                  : "border-[hsl(var(--border))] bg-[hsl(var(--card))] text-[hsl(var(--muted-foreground))] hover:text-[hsl(var(--foreground))]",
              )}
            >
              All ({profile.upcoming.length + profile.results.length})
            </button>
            {profile.competitions.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setCompFilter(c.id)}
                className={cn(
                  "rounded-lg border px-3 py-1 text-xs font-medium transition-colors",
                  compFilter === c.id
                    ? "border-[hsl(var(--accent))] bg-[hsl(var(--accent))] text-[hsl(var(--accent-foreground))]"
                    : "border-[hsl(var(--border))] bg-[hsl(var(--card))] text-[hsl(var(--muted-foreground))] hover:text-[hsl(var(--foreground))]",
                )}
              >
                {c.shortName}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-6">
          <div className="space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[hsl(var(--muted-foreground))]">
              Upcoming Fixtures ({filteredUpcoming.length})
            </h3>
            {filteredUpcoming.length ? (
              <div className="space-y-3">
                <div className="grid gap-3 md:grid-cols-2">
                  {filteredUpcoming
                    .slice(
                      (upcomingPage - 1) * TEAM_MATCH_PAGE_SIZE,
                      upcomingPage * TEAM_MATCH_PAGE_SIZE,
                    )
                    .map(({ comp, fixture }, i) => (
                      <MatchRowCard
                        key={fixture.fixture?.id ?? i}
                        comp={comp}
                        fixture={fixture}
                      />
                    ))}
                </div>
                <Pagination
                  page={upcomingPage}
                  totalItems={filteredUpcoming.length}
                  pageSize={TEAM_MATCH_PAGE_SIZE}
                  onPageChange={setUpcomingPage}
                />
              </div>
            ) : (
              <p className="rounded-xl border border-dashed border-[hsl(var(--border))] p-5 text-center text-sm text-[hsl(var(--muted-foreground))]">
                No upcoming fixtures in this filter.
              </p>
            )}
          </div>

          <div className="space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[hsl(var(--muted-foreground))]">
              Recent Results ({filteredResults.length})
            </h3>
            {filteredResults.length ? (
              <div className="space-y-3">
                <div className="grid gap-3 md:grid-cols-2">
                  {filteredResults
                    .slice(
                      (resultsPage - 1) * TEAM_MATCH_PAGE_SIZE,
                      resultsPage * TEAM_MATCH_PAGE_SIZE,
                    )
                    .map(({ comp, fixture }, i) => (
                      <MatchRowCard
                        key={fixture.fixture?.id ?? i}
                        comp={comp}
                        fixture={fixture}
                      />
                    ))}
                </div>
                <Pagination
                  page={resultsPage}
                  totalItems={filteredResults.length}
                  pageSize={TEAM_MATCH_PAGE_SIZE}
                  onPageChange={setResultsPage}
                />
              </div>
            ) : (
              <p className="rounded-xl border border-dashed border-[hsl(var(--border))] p-5 text-center text-sm text-[hsl(var(--muted-foreground))]">
                No finished results in this filter.
              </p>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}

function MatchRowCard({ comp, fixture }) {
  const finished = fixture.fixture?.status?.short === "FT";
  const isLive = fixture.fixture?.status?.short === "LIVE";
  const kickoff = fixture.fixture?.date;

  return (
    <Link
      href={`/club/match/${comp.id}/${encodeURIComponent(fixture.fixture?.id ?? "")}`}
      className="block rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-4 transition-colors hover:border-[hsl(var(--accent))]"
    >
      <div className="mb-2.5 flex items-center justify-between gap-2 text-xs text-[hsl(var(--muted-foreground))]">
        <span className="truncate font-medium text-wc-accent">
          {comp.shortName} · {fixture.league?.round}
        </span>
        <span className="shrink-0">
          {isLive ? (
            <span className="font-semibold text-emerald-500">LIVE</span>
          ) : finished ? (
            "FT"
          ) : kickoff ? (
            <LocalKickoffTime date={kickoff} />
          ) : (
            "TBD"
          )}
        </span>
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3">
        <div className="flex min-w-0 items-center gap-2">
          <ClubBadge name={fixture.teams?.home?.name} logo={fixture.teams?.home?.logo} />
          <span className="truncate text-sm font-medium">
            {fixture.teams?.home?.name}
          </span>
        </div>

        <div className="text-center">
          {finished || isLive ? (
            <span className="rounded-md bg-[hsl(var(--muted))] px-2.5 py-1 font-display text-lg tabular-nums">
              {fixture.goals?.home ?? 0} - {fixture.goals?.away ?? 0}
            </span>
          ) : kickoff ? (
            <span className="text-xs text-[hsl(var(--muted-foreground))]">
              <LocalKickoffDate date={kickoff} />
            </span>
          ) : (
            <span className="text-xs text-[hsl(var(--muted-foreground))]">vs</span>
          )}
        </div>

        <div className="flex min-w-0 items-center justify-end gap-2">
          <span className="truncate text-right text-sm font-medium">
            {fixture.teams?.away?.name}
          </span>
          <ClubBadge name={fixture.teams?.away?.name} logo={fixture.teams?.away?.logo} />
        </div>
      </div>
    </Link>
  );
}
