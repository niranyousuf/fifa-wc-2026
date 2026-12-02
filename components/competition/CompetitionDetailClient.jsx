"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Calendar } from "lucide-react";
import { ClubFavoriteStar } from "@/components/club/ClubFavoriteStar";
import { ClubBadge } from "@/components/home/ClubBadge";
import { LocalKickoffDate, LocalKickoffTime } from "@/components/LocalKickoffDateTime";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Pagination } from "@/components/ui/Pagination";
import { cn } from "@/lib/utils";

const PAGE_SIZE = 12;

const VIEW_TABS = [
  { id: "fixtures", label: "Upcoming" },
  { id: "results", label: "Results" },
  { id: "standings", label: "Standings" },
];

export function CompetitionDetailClient({ comp }) {
  const upcomingFixtures = useMemo(
    () =>
      (comp.fixtures ?? [])
        .filter((f) => f.fixture?.status?.short !== "FT")
        .sort((a, b) =>
          String(a.fixture?.date ?? "").localeCompare(String(b.fixture?.date ?? "")),
        ),
    [comp.fixtures],
  );

  const finishedFixtures = useMemo(
    () =>
      (comp.fixtures ?? [])
        .filter((f) => f.fixture?.status?.short === "FT")
        .sort((a, b) =>
          String(b.fixture?.date ?? "").localeCompare(String(a.fixture?.date ?? "")),
        ),
    [comp.fixtures],
  );

  const [activeTab, setActiveTab] = useState(() => {
    if (upcomingFixtures.length > 0) return "fixtures";
    if (finishedFixtures.length > 0) return "results";
    return "standings";
  });
  const [page, setPage] = useState(1);

  const activeList = activeTab === "fixtures" ? upcomingFixtures : finishedFixtures;
  const totalPages = Math.max(1, Math.ceil(activeList.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageItems = activeList.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE,
  );

  return (
    <div className="space-y-8">
      <Link
        href="/"
        className="inline-flex items-center gap-2 text-sm text-[hsl(var(--muted-foreground))] hover:text-[hsl(var(--foreground))]"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Home
      </Link>

      <section className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex items-center gap-4">
          {comp.logo && (
            <img
              src={comp.logo}
              alt={comp.name}
              className="h-12 w-12 shrink-0 rounded-xl bg-white/95 p-1.5 object-contain sm:h-14 sm:w-14"
            />
          )}
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-wc-accent">
              {comp.country ?? "UEFA Competition"}
            </p>
            <h1 className="font-display text-3xl tracking-wide sm:text-4xl md:text-5xl">
              {comp.name}
            </h1>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[hsl(var(--border))] bg-[hsl(var(--card))] px-3 py-1 text-xs text-[hsl(var(--muted-foreground))]">
            <Calendar className="h-3.5 w-3.5 text-wc-accent" />
            Season {comp.season}/{String(Number(comp.season) + 1).slice(-2)}
          </span>

          <div className="inline-flex rounded-lg border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-1">
            {VIEW_TABS.map((tab) => {
              const count =
                tab.id === "fixtures"
                  ? upcomingFixtures.length
                  : tab.id === "results"
                    ? finishedFixtures.length
                    : comp.standings?.[0]?.standings?.length ?? 0;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(tab.id);
                    setPage(1);
                  }}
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
      </section>

      {activeTab !== "standings" ? (
        pageItems.length ? (
          <div className="space-y-4">
            <div className="grid gap-3 md:grid-cols-2">
              {pageItems.map((fixture, idx) => {
                const finished = fixture.fixture?.status?.short === "FT";
                const isLive = fixture.fixture?.status?.short === "LIVE";
                const kickoff = fixture.fixture?.date;

                return (
                  <Link
                    key={fixture.fixture?.id ?? idx}
                    href={`/club/match/${comp.id}/${encodeURIComponent(fixture.fixture?.id ?? "")}`}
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

                      <div className="text-center">
                        {finished || isLive ? (
                          <span className="rounded-md bg-[hsl(var(--muted))] px-2.5 py-1 font-display text-lg tabular-nums">
                            {fixture.goals?.home ?? 0} - {fixture.goals?.away ?? 0}
                          </span>
                        ) : kickoff ? (
                          <span className="text-xs font-medium text-[hsl(var(--muted-foreground))]">
                            <LocalKickoffDate date={kickoff} />
                          </span>
                        ) : (
                          <span className="text-xs text-[hsl(var(--muted-foreground))]">
                            vs
                          </span>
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
              totalItems={activeList.length}
              pageSize={PAGE_SIZE}
              onPageChange={setPage}
            />
          </div>
        ) : (
          <p className="rounded-xl border border-dashed border-[hsl(var(--border))] p-8 text-center text-sm text-[hsl(var(--muted-foreground))]">
            No {activeTab === "fixtures" ? "upcoming fixtures" : "results"} available for {comp.name}.
          </p>
        )
      ) : comp.standings?.length ? (
        <div className="space-y-4">
          {comp.standings.map((group) => (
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
                          <div className="flex items-center gap-1.5">
                            <ClubFavoriteStar
                              clubSlug={row.team.id}
                              clubName={row.team.name}
                              size="sm"
                            />
                            <Link
                              href={`/club/team/${row.team.id}`}
                              className="flex items-center gap-2 hover:text-wc-accent"
                            >
                              <ClubBadge
                                name={row.team.name}
                                logo={row.team.logo}
                                size="sm"
                              />
                              <span className="font-medium">{row.team.name}</span>
                            </Link>
                          </div>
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
      ) : (
        <p className="rounded-xl border border-dashed border-[hsl(var(--border))] p-8 text-center text-sm text-[hsl(var(--muted-foreground))]">
          No standings table available for {comp.name}.
        </p>
      )}
    </div>
  );
}
