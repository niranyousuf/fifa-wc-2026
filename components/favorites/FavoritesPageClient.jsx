"use client";

import Link from "next/link";
import { Star } from "lucide-react";
import { useMemo } from "react";
import { ClubFavoriteStar } from "@/components/club/ClubFavoriteStar";
import { useFavoriteTeams } from "@/components/FavoriteTeamsProvider";
import { FavoriteTeamChips } from "@/components/favorites/FavoriteTeamChips";
import { ClubBadge } from "@/components/home/ClubBadge";
import { HomeUpcomingMatches } from "@/components/home/HomeUpcomingMatches";
import { LocalKickoffDate, LocalKickoffTime } from "@/components/LocalKickoffDateTime";
import { MatchCountdownSection } from "@/components/matches/MatchCountdownSection";
import { Badge } from "@/components/ui/badge";
import {
  filterFixturesForFavoriteTeams,
  listFinishedMatches,
  listUpcomingMatches,
} from "@/lib/utils";

function normClub(name = "") {
  return decodeURIComponent(String(name))
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\b(fc|cf|afc|sc|ac|as|ss|us|cd|ud|rc|sv|vfb|vfl|rb|tsg|bsc|fsv|ssc)\b/g, " ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

export function FavoritesPageClient({
  fixtures = [],
  teams = [],
  clubs = [],
  competitions = [],
}) {
  const { hydrated, favoriteIds, favoriteClubIds } = useFavoriteTeams();

  const favoriteClubs = useMemo(() => {
    if (!favoriteClubIds.length) return [];
    const bySlug = new Map(clubs.map((c) => [c.slug, c]));
    const byNorm = new Map(clubs.map((c) => [normClub(c.name), c]));

    return favoriteClubIds.map((slug) => {
      const matched =
        bySlug.get(slug) ?? byNorm.get(normClub(slug));
      if (matched) return matched;
      const decoded = decodeURIComponent(String(slug));
      return {
        name: decoded,
        slug,
        logo: null,
        competitions: [],
      };
    });
  }, [clubs, favoriteClubIds]);

  const favoriteClubMatches = useMemo(() => {
    if (!favoriteClubs.length) return { upcoming: [], results: [] };
    const clubKeys = new Set(favoriteClubs.map((c) => normClub(c.name)));
    const upcoming = [];
    const results = [];

    for (const comp of competitions) {
      for (const f of comp.fixtures ?? []) {
        const h = normClub(f.teams?.home?.name);
        const a = normClub(f.teams?.away?.name);
        if (!clubKeys.has(h) && !clubKeys.has(a)) continue;

        if (f.fixture?.status?.short === "FT") {
          results.push({ comp, fixture: f });
        } else {
          upcoming.push({ comp, fixture: f });
        }
      }
    }

    upcoming.sort((a, b) =>
      String(a.fixture.fixture?.date ?? "").localeCompare(
        String(b.fixture.fixture?.date ?? ""),
      ),
    );
    results.sort((a, b) =>
      String(b.fixture.fixture?.date ?? "").localeCompare(
        String(a.fixture.fixture?.date ?? ""),
      ),
    );

    return { upcoming, results };
  }, [favoriteClubs, competitions]);

  const favoriteTeams = useMemo(() => {
    if (!favoriteIds.length) return [];
    const set = new Set(favoriteIds);
    return teams.filter((team) => set.has(team.id));
  }, [teams, favoriteIds]);

  const favoriteUpcoming = useMemo(() => {
    if (!favoriteIds.length) return [];
    return filterFixturesForFavoriteTeams(
      listUpcomingMatches(fixtures),
      favoriteIds,
    );
  }, [fixtures, favoriteIds]);

  const favoriteResults = useMemo(() => {
    if (!favoriteIds.length) return [];
    return filterFixturesForFavoriteTeams(
      listFinishedMatches(fixtures),
      favoriteIds,
    );
  }, [fixtures, favoriteIds]);

  if (!hydrated) {
    return (
      <p className="text-sm text-[hsl(var(--muted-foreground))]">Loading your teams…</p>
    );
  }

  if (!favoriteIds.length && !favoriteClubIds.length) {
    return (
      <div className="rounded-xl border border-dashed border-[hsl(var(--border))] bg-[hsl(var(--card))] p-10 text-center">
        <Star
          className="mx-auto h-10 w-10 text-[hsl(var(--muted-foreground))]"
          aria-hidden
        />
        <h2 className="mt-4 font-display text-2xl tracking-wide">No teams starred yet</h2>
        <p className="mx-auto mt-2 max-w-md text-sm text-[hsl(var(--muted-foreground))]">
          Star clubs or national teams on the Teams page to build your personal feed here.
        </p>
        <Link
          href="/teams"
          className="mt-6 inline-flex items-center justify-center rounded-md bg-[hsl(var(--accent))] px-4 py-2 text-sm font-semibold text-[hsl(var(--accent-foreground))] transition-opacity hover:opacity-90"
        >
          Browse teams
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-10">
      <section className="space-y-2">
        <p className="text-sm uppercase tracking-[0.2em] text-wc-accent">Favorites</p>
        <h1 className="font-display text-3xl tracking-wide sm:text-4xl">
          Your Followed Teams
        </h1>
        <p className="max-w-2xl text-sm text-[hsl(var(--muted-foreground))]">
          Quick access to your starred clubs and World Cup 2026 nations.
        </p>
      </section>

      {favoriteClubs.length > 0 && (
        <section className="space-y-6">
          <div className="space-y-3">
            <h2 className="font-display text-2xl tracking-wide">Favorite Clubs</h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {favoriteClubs.map((club) => (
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
                  <div className="flex shrink-0 gap-1">
                    {club.competitions.slice(0, 2).map((c) => (
                      <Badge key={c.id} variant="outline" className="text-[10px]">
                        {c.shortName}
                      </Badge>
                    ))}
                  </div>
                </Link>
              ))}
            </div>
          </div>

          {favoriteClubMatches.upcoming.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[hsl(var(--muted-foreground))]">
                Upcoming Club Matches ({favoriteClubMatches.upcoming.length})
              </h3>
              <div className="grid gap-3 md:grid-cols-2">
                {favoriteClubMatches.upcoming.slice(0, 8).map(({ comp, fixture }, i) => (
                  <ClubFavMatchCard
                    key={fixture.fixture?.id ?? i}
                    comp={comp}
                    fixture={fixture}
                  />
                ))}
              </div>
            </div>
          )}

          {favoriteClubMatches.results.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[hsl(var(--muted-foreground))]">
                Recent Club Results ({favoriteClubMatches.results.length})
              </h3>
              <div className="grid gap-3 md:grid-cols-2">
                {favoriteClubMatches.results.slice(0, 8).map(({ comp, fixture }, i) => (
                  <ClubFavMatchCard
                    key={fixture.fixture?.id ?? i}
                    comp={comp}
                    fixture={fixture}
                  />
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {favoriteIds.length > 0 && (
        <section className="space-y-6 border-t border-[hsl(var(--border))] pt-8">
          <div className="space-y-3">
            <h2 className="font-display text-2xl tracking-wide">
              Favorite Countries (WC 2026)
            </h2>
            <FavoriteTeamChips teams={favoriteTeams} />
          </div>

          <div className="grid gap-8 lg:grid-cols-2 lg:gap-10">
            <div className="space-y-8">
              <HomeUpcomingMatches fixtures={fixtures} favoriteTeamsOnly />
            </div>

            <div className="space-y-8">
              <MatchCountdownSection
                id="favorites-countdown"
                title="Kickoff countdown"
                description="Every upcoming match with your starred nations"
                fixtures={favoriteUpcoming}
                emptyMessage="No upcoming matches for your teams."
              />

              <MatchCountdownSection
                id="favorites-results-countdown"
                title="Recent results"
                description="Latest finished matches involving your teams"
                fixtures={favoriteResults.slice(0, 8)}
                emptyMessage="No results yet for your teams."
              />
            </div>
          </div>
        </section>
      )}
    </div>
  );
}

function ClubFavMatchCard({ comp, fixture }) {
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
            <>
              <LocalKickoffDate date={kickoff} /> · <LocalKickoffTime date={kickoff} />
            </>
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
