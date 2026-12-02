"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Award, Calendar, Globe2, Trophy, Tv } from "lucide-react";
import { ClubBadge } from "@/components/home/ClubBadge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Pagination } from "@/components/ui/Pagination";
import {
  LocalKickoffDate,
  LocalKickoffTime,
} from "@/components/LocalKickoffDateTime";
import { cn } from "@/lib/utils";

const VIEW_TABS = [
  { id: "fixtures", label: "Upcoming" },
  { id: "results", label: "Results" },
  { id: "standings", label: "Standings" },
];

export function ClubFootballHub({
  competitions = [],
  activeTournament = null,
  anyRateLimited = false,
}) {
  const defaultCompId = useMemo(() => {
    const withData = competitions.find(
      (c) => c.fixtures?.length > 0 || c.standings?.length > 0,
    );
    return withData?.id ?? competitions[0]?.id ?? "ucl";
  }, [competitions]);

  const [selectedCompId, setSelectedCompId] = useState(defaultCompId);

  const activeComp = useMemo(
    () =>
      competitions.find((c) => c.id === selectedCompId) ??
      competitions[0] ??
      null,
    [competitions, selectedCompId],
  );

  const upcomingFixtures = useMemo(() => {
    if (!activeComp?.fixtures?.length) return [];
    return activeComp.fixtures
      .filter((f) => f.fixture?.status?.short !== "FT")
      .sort((a, b) =>
        String(a.fixture?.date ?? "").localeCompare(String(b.fixture?.date ?? "")),
      );
  }, [activeComp]);

  const finishedFixtures = useMemo(() => {
    if (!activeComp?.fixtures?.length) return [];
    return activeComp.fixtures
      .filter((f) => f.fixture?.status?.short === "FT")
      .sort((a, b) =>
        String(b.fixture?.date ?? "").localeCompare(String(a.fixture?.date ?? "")),
      );
  }, [activeComp]);

  const [activeTab, setActiveTab] = useState(() => {
    const initial =
      competitions.find((c) => c.id === defaultCompId) ?? competitions[0];
    const hasUpcoming = initial?.fixtures?.some(
      (f) => f.fixture?.status?.short !== "FT",
    );
    if (hasUpcoming) return "fixtures";
    const hasResults = initial?.fixtures?.some(
      (f) => f.fixture?.status?.short === "FT",
    );
    if (hasResults) return "results";
    return "standings";
  });

  function handleSelectComp(comp) {
    setSelectedCompId(comp.id);
    const hasUpcoming = comp.fixtures?.some(
      (f) => f.fixture?.status?.short !== "FT",
    );
    const hasResults = comp.fixtures?.some(
      (f) => f.fixture?.status?.short === "FT",
    );
    if (activeTab === "fixtures" && !hasUpcoming) {
      setActiveTab(hasResults ? "results" : "standings");
    } else if (activeTab === "results" && !hasResults) {
      setActiveTab(hasUpcoming ? "fixtures" : "standings");
    }
  }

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

  return (
    <div className="space-y-8">
      <TournamentSpotlightBanner activeTournament={activeTournament} />

      <section className="space-y-5">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-wc-accent">
              Club Football Hub
            </p>
            <h1 className="font-display text-3xl tracking-wide sm:text-4xl md:text-5xl">
              Top 5 Leagues &amp; UEFA
            </h1>
            <p className="mt-1 text-sm text-[hsl(var(--muted-foreground))]">
              Follow the UEFA Champions League, Europa League, Conference League, and Europe&apos;s top 5 domestic leagues.
            </p>
          </div>
          {activeComp && (
            <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-[hsl(var(--border))] bg-[hsl(var(--card))] px-3 py-1 text-xs text-[hsl(var(--muted-foreground))]">
              <Calendar className="h-3.5 w-3.5 text-wc-accent" />
              Season {activeComp.season}/{String(Number(activeComp.season) + 1).slice(-2)}
            </span>
          )}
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
                <CompetitionPill
                  key={comp.id}
                  comp={comp}
                  active={comp.id === activeComp?.id}
                  onSelect={() => handleSelectComp(comp)}
                />
              ))}
            </div>
          </div>

          <div className="border-t border-[hsl(var(--border))]/60 pt-3 space-y-2">
            <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[hsl(var(--muted-foreground))]">
              <Globe2 className="h-3.5 w-3.5 text-wc-accent" />
              World Top 5 Leagues
            </p>
            <div className="flex flex-wrap gap-2">
              {top5Comps.map((comp) => (
                <CompetitionPill
                  key={comp.id}
                  comp={comp}
                  active={comp.id === activeComp?.id}
                  onSelect={() => handleSelectComp(comp)}
                />
              ))}
            </div>
          </div>

          <div className="border-t border-[hsl(var(--border))]/60 pt-3 space-y-2">
            <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[hsl(var(--muted-foreground))]">
              <Award className="h-3.5 w-3.5 text-wc-accent" />
              Domestic Cups (Top 5 Countries)
            </p>
            <div className="flex flex-wrap gap-2">
              {cupComps.map((comp) => (
                <CompetitionPill
                  key={comp.id}
                  comp={comp}
                  active={comp.id === activeComp?.id}
                  onSelect={() => handleSelectComp(comp)}
                />
              ))}
            </div>
          </div>
        </div>

        {activeComp && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <h2 className="font-display text-2xl tracking-wide">
                  {activeComp.name}
                </h2>
                {activeComp.country && (
                  <span className="rounded-md bg-[hsl(var(--muted))] px-2 py-0.5 text-xs text-[hsl(var(--muted-foreground))]">
                    {activeComp.country}
                  </span>
                )}
              </div>

              <div className="inline-flex rounded-lg border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-1">
                {VIEW_TABS.map((tab) => {
                  const count =
                    tab.id === "fixtures"
                      ? upcomingFixtures.length
                      : tab.id === "results"
                        ? finishedFixtures.length
                        : activeComp.standings?.[0]?.standings?.length ?? 0;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveTab(tab.id)}
                      className={cn(
                        "rounded-md px-3 py-1.5 text-xs font-medium transition-colors sm:text-sm",
                        activeTab === tab.id
                          ? "bg-[hsl(var(--accent))] text-[hsl(var(--accent-foreground))]"
                          : "text-[hsl(var(--muted-foreground))] hover:text-[hsl(var(--foreground))]",
                      )}
                    >
                      {tab.label}
                      {count > 0 ? ` (${count})` : ""}
                    </button>
                  );
                })}
              </div>
            </div>

            {activeTab === "fixtures" && (
              <ClubFixturesGrid
                key={`${activeComp.id}-fixtures`}
                compId={activeComp.id}
                fixtures={upcomingFixtures}
                emptyMessage={`No upcoming fixtures cached for ${activeComp.name} yet.`}
              />
            )}

            {activeTab === "results" && (
              <ClubFixturesGrid
                key={`${activeComp.id}-results`}
                compId={activeComp.id}
                fixtures={finishedFixtures}
                emptyMessage={`No finished results cached for ${activeComp.name} yet.`}
              />
            )}

            {activeTab === "standings" && (
              <ClubStandingsView
                standings={activeComp.standings}
                compName={activeComp.name}
              />
            )}
          </div>
        )}
      </section>
    </div>
  );
}

function TournamentSpotlightBanner({ activeTournament }) {
  if (activeTournament) {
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

  return (
    <section className="rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-4 sm:p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.2em] text-wc-accent">
            <Trophy className="h-3.5 w-3.5" />
            Tournament Archive
          </p>
          <p className="text-sm font-medium text-[hsl(var(--foreground))]">
            FIFA World Cup 2026 has concluded — all final standings, match results, teams, and knockout bracket are preserved.
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">
          <Link
            href="/hub"
            className="rounded-lg bg-[hsl(var(--accent))] px-3.5 py-2 text-xs font-semibold text-[hsl(var(--accent-foreground))] transition-opacity hover:opacity-90 sm:text-sm"
          >
            WC 2026 Hub
          </Link>
          <Link
            href="/simulator"
            className="rounded-lg border border-[hsl(var(--border))] px-3.5 py-2 text-xs font-medium text-[hsl(var(--foreground))] transition-colors hover:bg-[hsl(var(--muted))] sm:text-sm"
          >
            Simulator
          </Link>
        </div>
      </div>
    </section>
  );
}

function CompetitionPill({ comp, active, onSelect }) {
  const hasAnyData = comp.fixtures?.length > 0 || comp.standings?.length > 0;
  return (
    <button
      type="button"
      onClick={onSelect}
      className={cn(
        "inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors sm:text-sm",
        active
          ? "border-[hsl(var(--accent))] bg-[hsl(var(--accent))] text-[hsl(var(--accent-foreground))]"
          : "border-[hsl(var(--border))] bg-[hsl(var(--background))] text-[hsl(var(--foreground))] hover:bg-[hsl(var(--muted))]",
      )}
    >
      <span>{comp.shortName}</span>
      {!hasAnyData && (
        <span
          className={cn(
            "text-[10px] uppercase",
            active ? "opacity-80" : "text-[hsl(var(--muted-foreground))]",
          )}
        >
          •
        </span>
      )}
    </button>
  );
}

const PAGE_SIZE = 12;

function ClubFixturesGrid({ compId, fixtures, emptyMessage }) {
  const [page, setPage] = useState(1);
  const totalPages = Math.max(1, Math.ceil(fixtures.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);

  useEffect(() => {
    setPage(1);
  }, [compId, fixtures.length]);

  if (!fixtures.length) {
    return (
      <div className="rounded-xl border border-dashed border-[hsl(var(--border))] p-8 text-center text-sm text-[hsl(var(--muted-foreground))]">
        <p>{emptyMessage}</p>
      </div>
    );
  }

  const pageItems = fixtures.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE,
  );

  return (
    <div className="space-y-4">
      <div className="grid gap-3 md:grid-cols-2">
        {pageItems.map((fixture, idx) => {
        const finished = fixture.fixture?.status?.short === "FT";
        const isLive = fixture.fixture?.status?.short === "LIVE";
        const kickoff = fixture.fixture?.date;
        const matchHref = `/club/match/${compId}/${encodeURIComponent(fixture.fixture?.id ?? "")}`;

        return (
          <Link
            key={fixture.fixture?.id ?? `${fixture.teams?.home?.name}-${idx}`}
            href={matchHref}
            className="block rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-4 transition-colors hover:border-[hsl(var(--accent))]"
          >
            <div className="mb-3 flex items-center justify-between gap-2 text-xs text-[hsl(var(--muted-foreground))]">
              <span className="truncate">{fixture.league?.round}</span>
              <span className="shrink-0 whitespace-nowrap">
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
                <ClubBadge
                  name={fixture.teams?.home?.name}
                  logo={fixture.teams?.home?.logo}
                />
                <span className="truncate text-sm font-medium">
                  {fixture.teams?.home?.name}
                </span>
              </div>

              <div className="flex flex-col items-center justify-center text-center">
                {finished || isLive ? (
                  <span className="rounded-md bg-[hsl(var(--muted))] px-2.5 py-1 font-display text-lg tracking-wider tabular-nums">
                    {fixture.goals?.home ?? 0} - {fixture.goals?.away ?? 0}
                  </span>
                ) : kickoff ? (
                  <span className="text-xs font-medium text-[hsl(var(--muted-foreground))]">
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
                <ClubBadge
                  name={fixture.teams?.away?.name}
                  logo={fixture.teams?.away?.logo}
                />
              </div>
            </div>
          </Link>
        );
        })}
      </div>
      <Pagination
        page={safePage}
        totalItems={fixtures.length}
        pageSize={PAGE_SIZE}
        onPageChange={setPage}
      />
    </div>
  );
}

function ClubStandingsView({ standings, compName }) {
  if (!standings?.length) {
    return (
      <div className="rounded-xl border border-dashed border-[hsl(var(--border))] p-8 text-center text-sm text-[hsl(var(--muted-foreground))]">
        No standings table cached for {compName} yet.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {standings.map((group) => (
        <Card key={group.group} className="overflow-hidden">
          <CardHeader className="border-b border-[hsl(var(--border))] px-5 py-3">
            <CardTitle className="leading-none">{group.group}</CardTitle>
          </CardHeader>
          <CardContent className="overflow-x-auto p-0">
            <table className="w-full min-w-[680px] text-sm">
              <thead>
                <tr className="border-b border-[hsl(var(--border))] text-left text-xs uppercase tracking-wide text-[hsl(var(--muted-foreground))]">
                  <th className="w-12 px-2 py-3 text-center">#</th>
                  <th className="px-3 py-3">Club</th>
                  <th className="w-12 px-2 py-3 text-center">P</th>
                  <th className="w-12 px-2 py-3 text-center">W</th>
                  <th className="w-12 px-2 py-3 text-center">D</th>
                  <th className="w-12 px-2 py-3 text-center">L</th>
                  <th className="w-14 px-2 py-3 text-center">GF</th>
                  <th className="w-14 px-2 py-3 text-center">GA</th>
                  <th className="w-14 px-2 py-3 text-center">GD</th>
                  <th className="w-14 px-2 py-3 text-center">Pts</th>
                </tr>
              </thead>
              <tbody>
                {group.standings.map((row) => (
                  <tr
                    key={row.team.id}
                    className={cn(
                      "border-b border-[hsl(var(--border))]/60 transition-colors last:border-0",
                      row.rank <= 4 && "bg-emerald-500/10 hover:bg-emerald-500/15",
                      row.rank > 4 && row.rank <= 6 && "bg-sky-500/10 hover:bg-sky-500/15",
                      row.rank > 6 && "hover:bg-[hsl(var(--muted))]/40",
                    )}
                  >
                    <td className="px-2 py-2.5 text-center font-medium tabular-nums">
                      {row.rank}
                    </td>
                    <td className="px-3 py-2.5">
                      <Link
                        href={`/club/team/${row.team.id}`}
                        className="flex items-center gap-2.5 hover:text-wc-accent"
                      >
                        <ClubBadge
                          name={row.team.name}
                          logo={row.team.logo}
                          size="sm"
                        />
                        <span className="font-medium">{row.team.name}</span>
                      </Link>
                    </td>
                    <td className="px-2 py-2.5 text-center tabular-nums">{row.all.played}</td>
                    <td className="px-2 py-2.5 text-center tabular-nums">{row.all.win}</td>
                    <td className="px-2 py-2.5 text-center tabular-nums">{row.all.draw}</td>
                    <td className="px-2 py-2.5 text-center tabular-nums">{row.all.lose}</td>
                    <td className="px-2 py-2.5 text-center tabular-nums">{row.all.goals.for}</td>
                    <td className="px-2 py-2.5 text-center tabular-nums">{row.all.goals.against}</td>
                    <td className="px-2 py-2.5 text-center tabular-nums">
                      {row.goalsDiff > 0 ? `+${row.goalsDiff}` : row.goalsDiff}
                    </td>
                    <td className="px-2 py-2.5 text-center font-semibold tabular-nums">
                      {row.points}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
