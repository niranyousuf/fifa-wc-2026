import "server-only";

import fs from "fs";
import path from "path";
import { cache } from "react";
import { CACHE_MAX_STALE_MS, CACHE_REVALIDATE_SECONDS } from "@/lib/cacheConfig";
import {
  CLUB_COMPETITIONS,
  CLUB_FALLBACK_SEASON,
  CLUB_SEASON,
} from "@/lib/competitions";
import {
  getActiveZafronixKeyIndices,
  getZafronixApiKeys,
  markZafronixKeyExhausted,
} from "@/lib/zafronixKeys";

const CLUB_CACHE_DIR = path.join(process.cwd(), "data", "api-cache", "clubs");
const clubMemoryCache = new Map();
const STALE_MULTIPLIER = 6;

function clubCacheFile(compId, key) {
  const safeKey = key.replace(/[^a-zA-Z0-9_-]+/g, "_");
  return path.join(CLUB_CACHE_DIR, compId, `${safeKey}.json`);
}

function readClubDisk(compId, key) {
  try {
    const filePath = clubCacheFile(compId, key);
    if (!fs.existsSync(filePath)) return null;
    const stat = fs.statSync(filePath);
    const parsed = JSON.parse(fs.readFileSync(filePath, "utf8"));
    return {
      data: parsed.data,
      savedAt: parsed.savedAt ?? stat.mtimeMs,
    };
  } catch {
    return null;
  }
}

function writeClubDisk(compId, key, data) {
  try {
    const filePath = clubCacheFile(compId, key);
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    fs.writeFileSync(
      filePath,
      JSON.stringify({ savedAt: Date.now(), data }, null, 2),
    );
  } catch {
    // Best-effort on serverless environments.
  }
}

function resolveClubStale(compId, cacheKey, memEntry, now) {
  const disk = readClubDisk(compId, cacheKey);
  if (disk && now - disk.savedAt <= CACHE_MAX_STALE_MS) {
    return disk.data;
  }
  if (memEntry && now < memEntry.staleUntil) {
    return memEntry.data;
  }
  return null;
}

async function clubFetch(comp, apiPath, cacheKey, { revalidate = CACHE_REVALIDATE_SECONDS } = {}) {
  const fullCacheKey = `${comp.id}:${cacheKey}`;
  const now = Date.now();
  const maxAgeMs = revalidate * 1000;
  const memEntry = clubMemoryCache.get(fullCacheKey);

  if (memEntry && now < memEntry.freshUntil) {
    return { data: memEntry.data, fromDiskCache: false, rateLimited: false };
  }

  const disk = readClubDisk(comp.id, cacheKey);
  if (disk && now - disk.savedAt <= maxAgeMs) {
    clubMemoryCache.set(fullCacheKey, {
      data: disk.data,
      freshUntil: now + maxAgeMs,
      staleUntil: now + maxAgeMs * STALE_MULTIPLIER,
    });
    return { data: disk.data, fromDiskCache: true, rateLimited: false };
  }

  const apiKeys = getZafronixApiKeys();
  if (!apiKeys.length) {
    const stale = resolveClubStale(comp.id, cacheKey, memEntry, now);
    return { data: stale, fromDiskCache: Boolean(stale), rateLimited: false };
  }

  const url = `https://api.zafronix.com/${comp.slug}/v1${apiPath}`;
  const keyIndices = getActiveZafronixKeyIndices(apiKeys);

  if (!keyIndices.length) {
    const stale = resolveClubStale(comp.id, cacheKey, memEntry, now);
    return { data: stale, fromDiskCache: Boolean(stale), rateLimited: true };
  }

  let sawRateLimit = false;

  for (const keyIndex of keyIndices) {
    const apiKey = apiKeys[keyIndex];
    let response;
    try {
      response = await fetch(url, {
        headers: { "X-API-Key": apiKey },
        next: { revalidate },
      });
    } catch {
      const stale = resolveClubStale(comp.id, cacheKey, memEntry, now);
      return { data: stale, fromDiskCache: Boolean(stale), rateLimited: false };
    }

    if (response.ok) {
      const data = await response.json();
      clubMemoryCache.set(fullCacheKey, {
        data,
        freshUntil: now + maxAgeMs,
        staleUntil: now + maxAgeMs * STALE_MULTIPLIER,
      });
      writeClubDisk(comp.id, cacheKey, data);
      return { data, fromDiskCache: false, rateLimited: false };
    }

    if (response.status === 429) {
      sawRateLimit = true;
      markZafronixKeyExhausted(keyIndex, response.headers.get("retry-after"));
      continue;
    }

    if (response.status === 401 || response.status === 403) {
      continue;
    }

    // 404 (e.g., /standings on knockout-only competition or unavailable season)
    break;
  }

  const stale = resolveClubStale(comp.id, cacheKey, memEntry, now);
  return { data: stale, fromDiskCache: Boolean(stale), rateLimited: sawRateLimit };
}

function extractList(payload, keys = ["data", "matches", "teams", "standings", "table", "rows", "response", "items"]) {
  if (Array.isArray(payload)) return payload;
  if (!payload || typeof payload !== "object") return [];
  for (const key of keys) {
    if (Array.isArray(payload[key])) {
      return payload[key];
    }
  }
  return [];
}

function buildLogoMap(teamsPayload) {
  const list = extractList(teamsPayload, ["data", "teams", "response", "items"]);
  const map = {};
  for (const team of list) {
    if (!team || typeof team !== "object") continue;
    const name = team.name ?? team.team ?? team.shortName;
    const logo = team.crest ?? team.crestUrl ?? team.logo ?? team.badge ?? team.flagUrl ?? null;
    if (name && logo) {
      map[name] = logo;
    }
  }
  return map;
}

function normalizeClubMatch(match, comp, logos = {}) {
  const hasScores =
    match.homeScore !== null &&
    match.homeScore !== undefined &&
    match.awayScore !== null &&
    match.awayScore !== undefined;
  const statusRaw = String(match.status ?? "").toLowerCase();
  const finished = hasScores || statusRaw === "finished" || statusRaw === "ft";

  const homeName =
    match.homeTeam?.name ?? match.homeTeam ?? match.home ?? match.homeRef ?? "TBD";
  const awayName =
    match.awayTeam?.name ?? match.awayTeam ?? match.away ?? match.awayRef ?? "TBD";

  const matchId = match.id ?? match.matchId;
  const roundLabel =
    match.matchday != null
      ? `Matchday ${match.matchday}`
      : match.stageNormalized ?? match.stage ?? comp.shortName;

  return {
    fixture: {
      id: matchId != null ? `${comp.id}-${matchId}` : null,
      date: match.kickoffUtc ?? match.utcDate ?? (match.date ? `${match.date}T12:00:00.000Z` : null),
      status: {
        short: finished ? "FT" : statusRaw === "live" || statusRaw === "in_play" ? "LIVE" : "NS",
        long: finished ? "Match Finished" : "Scheduled",
      },
      venue: {
        name: match.stadium ?? match.venue ?? null,
        city: match.city ?? null,
      },
    },
    league: {
      id: comp.id,
      name: comp.shortName,
      round: roundLabel,
    },
    teams: {
      home: {
        id: encodeURIComponent(homeName),
        name: homeName,
        logo: match.homeCrest ?? match.homeLogo ?? logos[homeName] ?? null,
      },
      away: {
        id: encodeURIComponent(awayName),
        name: awayName,
        logo: match.awayCrest ?? match.awayLogo ?? logos[awayName] ?? null,
      },
    },
    goals: finished
      ? { home: match.homeScore, away: match.awayScore }
      : { home: null, away: null },
  };
}

function normalizeClubStandings(standingsPayload, comp, logos = {}) {
  if (!standingsPayload) return [];

  if (standingsPayload.groups && typeof standingsPayload.groups === "object") {
    return Object.keys(standingsPayload.groups)
      .sort()
      .map((groupKey) => ({
        group: groupKey.startsWith("Group") ? groupKey : `Group ${groupKey}`,
        standings: mapStandingRows(standingsPayload.groups[groupKey], logos),
      }));
  }

  const rows = extractList(standingsPayload, [
    "standings",
    "table",
    "data",
    "rows",
    "response",
  ]);

  if (!Array.isArray(rows) || !rows.length) return [];

  return [
    {
      group: `${comp.name} Table`,
      standings: mapStandingRows(rows, logos),
    },
  ];
}

function mapStandingRows(rows, logos) {
  return rows.map((row, index) => {
    const teamName = row.team?.name ?? row.team ?? row.name ?? `Team ${index + 1}`;
    const goalsFor = row.goalsFor ?? row.gf ?? row.goals?.for ?? 0;
    const goalsAgainst = row.goalsAgainst ?? row.ga ?? row.goals?.against ?? 0;
    const goalDifference =
      row.goalDifference ?? row.gd ?? row.goalsDiff ?? goalsFor - goalsAgainst;

    return {
      rank: row.position ?? row.rank ?? index + 1,
      team: {
        id: encodeURIComponent(teamName),
        name: teamName,
        logo: row.crest ?? row.logo ?? row.team?.crest ?? logos[teamName] ?? null,
      },
      points: row.points ?? row.pts ?? 0,
      goalsDiff: goalDifference,
      all: {
        played: row.played ?? row.p ?? row.mp ?? 0,
        win: row.won ?? row.w ?? 0,
        draw: row.drawn ?? row.d ?? 0,
        lose: row.lost ?? row.l ?? 0,
        goals: {
          for: goalsFor,
          against: goalsAgainst,
        },
      },
    };
  });
}

async function fetchCompetitionWithSeasonFallback(comp) {
  const seasonsToTry =
    CLUB_SEASON === CLUB_FALLBACK_SEASON
      ? [CLUB_SEASON]
      : [CLUB_SEASON, CLUB_FALLBACK_SEASON];

  let activeSeason = CLUB_SEASON;
  let matchesRes = { data: null, fromDiskCache: false, rateLimited: false };

  for (const season of seasonsToTry) {
    const attempt = await clubFetch(
      comp,
      `/matches?season=${season}`,
      `matches_${season}`,
    );
    const list = extractList(attempt.data, ["data", "matches", "response", "items"]);

    if (list.length > 0) {
      activeSeason = season;
      matchesRes = attempt;
      break;
    }

    if (season === CLUB_SEASON) {
      matchesRes = attempt;
    }
  }

  const [teamsRes, standingsRes] = await Promise.all([
    clubFetch(comp, `/teams?season=${activeSeason}`, `teams_${activeSeason}`),
    comp.hasStandings
      ? clubFetch(
          comp,
          `/standings?season=${activeSeason}`,
          `standings_${activeSeason}`,
        )
      : Promise.resolve({ data: null, fromDiskCache: false, rateLimited: false }),
  ]);

  const logos = buildLogoMap(teamsRes.data);
  const rawMatches = extractList(matchesRes.data, [
    "data",
    "matches",
    "response",
    "items",
  ]);

  const fixtures = rawMatches.map((m) => normalizeClubMatch(m, comp, logos));
  const standings = normalizeClubStandings(standingsRes.data, comp, logos);

  return {
    id: comp.id,
    name: comp.name,
    shortName: comp.shortName,
    badge: comp.badge,
    country: comp.country ?? null,
    category: comp.category,
    season: activeSeason,
    fixtures,
    standings,
    fromDiskCache: matchesRes.fromDiskCache || standingsRes.fromDiskCache,
    rateLimited: matchesRes.rateLimited || standingsRes.rateLimited,
  };
}

export const getAllClubCompetitionsDataSafe = cache(async () => {
  const results = await Promise.all(
    CLUB_COMPETITIONS.map((comp) => fetchCompetitionWithSeasonFallback(comp)),
  );

  return {
    competitions: results,
    anyRateLimited: results.some((r) => r.rateLimited),
    anyFromDiskCache: results.some((r) => r.fromDiskCache),
  };
});
