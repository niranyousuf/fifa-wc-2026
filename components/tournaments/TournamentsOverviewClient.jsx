"use client";

import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { ClubBadge } from "@/components/home/ClubBadge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export function TournamentsOverviewClient({ competitions = [] }) {
  const uefa = competitions.filter((c) => c.category === "uefa");
  const top5 = competitions.filter((c) => c.category === "top5");
  const cups = competitions.filter((c) => c.category === "cups");

  return (
    <div className="space-y-10">
      <section className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-wc-accent">
          Tournaments
        </p>
        <h1 className="font-display text-3xl tracking-wide sm:text-4xl">
          Leagues, UEFA &amp; Domestic Cups
        </h1>
        <p className="max-w-2xl text-sm text-[hsl(var(--muted-foreground))]">
          Top 5 standings snapshot for every major league and UEFA competition. Click any card to open its full fixtures, results, and table.
        </p>
      </section>

      <TournamentSection title="UEFA Competitions" items={uefa} />
      <TournamentSection title="World Top 5 Leagues" items={top5} />
      <TournamentSection title="Domestic Cups" items={cups} />
    </div>
  );
}

function TournamentSection({ title, items }) {
  if (!items.length) return null;

  return (
    <section className="space-y-4">
      <h2 className="font-display text-2xl tracking-wide">{title}</h2>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {items.map((comp) => {
          const topRows = comp.standings?.[0]?.standings?.slice(0, 5) ?? [];
          const upcomingCount = (comp.fixtures ?? []).filter(
            (f) => f.fixture?.status?.short !== "FT",
          ).length;
          const totalCount = comp.fixtures?.length ?? 0;

          return (
            <Link
              key={comp.id}
              href={`/competition/${comp.id}`}
              className="group block"
            >
              <Card className="h-full overflow-hidden transition-colors group-hover:border-[hsl(var(--accent))]">
                <CardHeader className="flex flex-row items-center justify-between gap-3 border-b border-[hsl(var(--border))] px-4 py-3.5">
                  <div className="flex min-w-0 items-center gap-3">
                    {comp.logo && (
                      <img
                        src={comp.logo}
                        alt={comp.name}
                        className="h-8 w-8 shrink-0 rounded-md bg-white/95 p-1 object-contain"
                      />
                    )}
                    <div className="min-w-0">
                      <CardTitle className="truncate text-base group-hover:text-wc-accent">
                        {comp.name}
                      </CardTitle>
                      <p className="text-xs text-[hsl(var(--muted-foreground))]">
                        {comp.country ?? "UEFA"}
                      </p>
                    </div>
                  </div>
                  <ChevronRight className="h-4 w-4 shrink-0 text-[hsl(var(--muted-foreground))] transition-transform group-hover:translate-x-0.5 group-hover:text-wc-accent" />
                </CardHeader>

                <CardContent className="p-0">
                  {topRows.length > 0 ? (
                    <table className="w-full text-xs">
                      <thead>
                        <tr className="border-b border-[hsl(var(--border))]/60 text-[hsl(var(--muted-foreground))]">
                          <th className="w-8 px-2 py-2 text-center">#</th>
                          <th className="px-2 py-2 text-left">Club</th>
                          <th className="w-8 px-1.5 py-2 text-center">P</th>
                          <th className="w-10 px-1.5 py-2 text-center">GD</th>
                          <th className="w-10 px-2 py-2 text-center">Pts</th>
                        </tr>
                      </thead>
                      <tbody>
                        {topRows.map((row) => (
                          <tr
                            key={row.team.id}
                            className="border-b border-[hsl(var(--border))]/40 last:border-0"
                          >
                            <td className="px-2 py-2 text-center font-medium tabular-nums text-[hsl(var(--muted-foreground))]">
                              {row.rank}
                            </td>
                            <td className="px-2 py-2">
                              <div className="flex min-w-0 items-center gap-2">
                                <ClubBadge
                                  name={row.team.name}
                                  logo={row.team.logo}
                                  size="sm"
                                />
                                <span className="truncate font-medium">
                                  {row.team.name}
                                </span>
                              </div>
                            </td>
                            <td className="px-1.5 py-2 text-center tabular-nums">
                              {row.all.played}
                            </td>
                            <td className="px-1.5 py-2 text-center tabular-nums">
                              {row.goalsDiff > 0 ? `+${row.goalsDiff}` : row.goalsDiff}
                            </td>
                            <td className="px-2 py-2 text-center font-semibold tabular-nums">
                              {row.points}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  ) : (
                    <div className="flex items-center justify-between px-4 py-5 text-xs text-[hsl(var(--muted-foreground))]">
                      <span>
                        {upcomingCount > 0
                          ? `${upcomingCount} upcoming match${upcomingCount > 1 ? "es" : ""}`
                          : `${totalCount} match${totalCount !== 1 ? "es" : ""} tracked`}
                      </span>
                      <span className="font-medium text-wc-accent">
                        Open bracket &amp; matches →
                      </span>
                    </div>
                  )}
                </CardContent>
              </Card>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
