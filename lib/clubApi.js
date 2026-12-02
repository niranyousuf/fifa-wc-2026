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

const CLUB_ALIASES = {
  "man utd": "manchester united",
  "man united": "manchester united",
  "man city": "manchester city",
  "nottm forest": "nottingham forest",
  "nott m forest": "nottingham forest",
  wolves: "wolverhampton wanderers",
  wolverhampton: "wolverhampton wanderers",
  spurs: "tottenham hotspur",
  tottenham: "tottenham hotspur",
  psg: "paris saint germain",
  "paris sg": "paris saint germain",
  "bayern munich": "bayern munchen",
  "bayern": "bayern munchen",
  dortmund: "borussia dortmund",
  leverkusen: "bayer leverkusen",
  "inter": "inter milan",
  internazionale: "inter milan",
  milan: "ac milan",
  atletico: "atletico madrid",
  "atletico de madrid": "atletico madrid",
  "ath bilbao": "athletic club",
  "athletic bilbao": "athletic club",
  "real sociedad": "real sociedad",
  "newcastle": "newcastle united",
  "west ham": "west ham united",
  "brighton": "brighton hove albion",
  "brighton and hove albion": "brighton hove albion",
  "crystal palace": "crystal palace",
  "leicester": "leicester city",
  "ipswich": "ipswich town",
};

export function normalizeClubKey(name = "") {
  const base = String(name)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\b(fc|cf|afc|sc|ac|as|ss|us|cd|ud|rc|sv|vfb|vfl|rb|tsg|bsc|fsv|ssc)\b/g, " ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
  return CLUB_ALIASES[base] ?? base;
}

export function clubSlugFromName(name = "") {
  return encodeURIComponent(String(name).trim());
}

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
  if (!comp.slug) {
    return { data: null, fromDiskCache: false, rateLimited: false };
  }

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

    break;
  }

  const stale = resolveClubStale(comp.id, cacheKey, memEntry, now);
  return { data: stale, fromDiskCache: Boolean(stale), rateLimited: sawRateLimit };
}

async function espnFetch(
  comp,
  endpoint,
  cacheKey,
  { revalidate = CACHE_REVALIDATE_SECONDS, apiVersion = "site/v2" } = {},
) {
  if (!comp.espnSlug) return null;

  const fullCacheKey = `espn:${comp.id}:${cacheKey}`;
  const now = Date.now();
  const maxAgeMs = revalidate * 1000;
  const memEntry = clubMemoryCache.get(fullCacheKey);

  if (memEntry && now < memEntry.freshUntil) {
    return memEntry.data;
  }

  const disk = readClubDisk(comp.id, cacheKey);
  if (disk && now - disk.savedAt <= maxAgeMs) {
    clubMemoryCache.set(fullCacheKey, {
      data: disk.data,
      freshUntil: now + maxAgeMs,
      staleUntil: now + maxAgeMs * STALE_MULTIPLIER,
    });
    return disk.data;
  }

  const url = `https://site.api.espn.com/apis/${apiVersion}/sports/soccer/${comp.espnSlug}/${endpoint}`;
  try {
    const response = await fetch(url, { next: { revalidate } });
    if (!response.ok) {
      return resolveClubStale(comp.id, cacheKey, memEntry, now);
    }
    const data = await response.json();
    clubMemoryCache.set(fullCacheKey, {
      data,
      freshUntil: now + maxAgeMs,
      staleUntil: now + maxAgeMs * STALE_MULTIPLIER,
    });
    writeClubDisk(comp.id, cacheKey, data);
    return data;
  } catch {
    return resolveClubStale(comp.id, cacheKey, memEntry, now);
  }
}

function extractList(
  payload,
  keys = ["data", "matches", "teams", "standings", "table", "rows", "response", "items"],
) {
  if (Array.isArray(payload)) return payload;
  if (!payload || typeof payload !== "object") return [];
  for (const key of keys) {
    if (Array.isArray(payload[key])) {
      return payload[key];
    }
  }
  return [];
}

function registerLogo(logoMap, name, logo) {
  if (!name || !logo) return;
  logoMap.byExact.set(name, logo);
  const key = normalizeClubKey(name);
  if (key) logoMap.byKey.set(key, logo);
}

function lookupLogo(logoMap, name) {
  if (!name) return null;
  if (logoMap.byExact.has(name)) return logoMap.byExact.get(name);
  const key = normalizeClubKey(name);
  if (key && logoMap.byKey.has(key)) return logoMap.byKey.get(key);
  return null;
}

function buildLogoMap(teamsPayload, espnTeamsPayload, espnScoreboardPayload) {
  const logoMap = { byExact: new Map(), byKey: new Map() };

  for (const team of extractList(teamsPayload, ["data", "teams", "response", "items"])) {
    if (!team || typeof team !== "object") continue;
    const name = team.name ?? team.team ?? team.shortName;
    const logo = team.crest ?? team.crestUrl ?? team.logo ?? team.badge ?? team.flagUrl ?? null;
    registerLogo(logoMap, name, logo);
  }

  const espnTeams = espnTeamsPayload?.sports?.[0]?.leagues?.[0]?.teams ?? [];
  for (const entry of espnTeams) {
    const t = entry?.team ?? entry;
    if (!t) continue;
    const logo = t.logos?.[0]?.href ?? t.logo ?? null;
    registerLogo(logoMap, t.displayName, logo);
    registerLogo(logoMap, t.shortDisplayName, logo);
    registerLogo(logoMap, t.name, logo);
  }

  for (const ev of espnScoreboardPayload?.events ?? []) {
    const comps = ev?.competitions?.[0]?.competitors ?? [];
    for (const c of comps) {
      const t = c?.team;
      if (!t) continue;
      const logo = t.logo ?? t.logos?.[0]?.href ?? null;
      registerLogo(logoMap, t.displayName, logo);
      registerLogo(logoMap, t.shortDisplayName, logo);
      registerLogo(logoMap, t.name, logo);
    }
  }

  return logoMap;
}

function normalizeZafronixMatch(match, comp, logoMap) {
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

  const matchId = match.id ?? match.matchId ?? `${homeName}-${awayName}-${match.date ?? ""}`;
  const roundLabel =
    match.matchday != null
      ? `Matchday ${match.matchday}`
      : match.stageNormalized ?? match.stage ?? comp.shortName;

  return {
    fixture: {
      id: `${comp.id}-${matchId}`,
      espnId: null,
      date:
        match.kickoffUtc ??
        match.utcDate ??
        (match.date ? `${match.date}T12:00:00.000Z` : null),
      status: {
        short: finished
          ? "FT"
          : statusRaw === "live" || statusRaw === "in_play"
            ? "LIVE"
            : "NS",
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
      fullName: comp.name,
      round: roundLabel,
    },
    teams: {
      home: {
        id: clubSlugFromName(homeName),
        name: homeName,
        logo: match.homeCrest ?? match.homeLogo ?? lookupLogo(logoMap, homeName),
      },
      away: {
        id: clubSlugFromName(awayName),
        name: awayName,
        logo: match.awayCrest ?? match.awayLogo ?? lookupLogo(logoMap, awayName),
      },
    },
    goals: finished
      ? { home: match.homeScore, away: match.awayScore }
      : { home: null, away: null },
  };
}

function normalizeEspnEvent(event, comp, logoMap) {
  const competition = event?.competitions?.[0];
  if (!competition) return null;

  const competitors = competition.competitors ?? [];
  const homeComp = competitors.find((c) => c.homeAway === "home") ?? competitors[0];
  const awayComp = competitors.find((c) => c.homeAway === "away") ?? competitors[1];
  if (!homeComp || !awayComp) return null;

  const homeName = homeComp.team?.displayName ?? homeComp.team?.name ?? "TBD";
  const awayName = awayComp.team?.displayName ?? awayComp.team?.name ?? "TBD";
  const state = event?.status?.type?.state;
  const completed = Boolean(event?.status?.type?.completed) || state === "post";
  const isLive = state === "in";

  const homeScore = homeComp.score != null && homeComp.score !== "" ? Number(homeComp.score) : null;
  const awayScore = awayComp.score != null && awayComp.score !== "" ? Number(awayComp.score) : null;

  return {
    fixture: {
      id: `espn-${event.id}`,
      espnId: String(event.id),
      date: event.date ?? competition.date ?? null,
      status: {
        short: completed ? "FT" : isLive ? "LIVE" : "NS",
        long:
          event?.status?.type?.detail ??
          event?.status?.type?.description ??
          (completed ? "Match Finished" : isLive ? "In Play" : "Scheduled"),
      },
      venue: {
        name: competition.venue?.fullName ?? null,
        city: competition.venue?.address?.city ?? null,
      },
    },
    league: {
      id: comp.id,
      name: comp.shortName,
      fullName: comp.name,
      round:
        event?.season?.slug ??
        competition?.notes?.[0]?.headline ??
        comp.shortName,
    },
    teams: {
      home: {
        id: clubSlugFromName(homeName),
        name: homeName,
        logo: homeComp.team?.logo ?? lookupLogo(logoMap, homeName),
      },
      away: {
        id: clubSlugFromName(awayName),
        name: awayName,
        logo: awayComp.team?.logo ?? lookupLogo(logoMap, awayName),
      },
    },
    goals:
      completed || isLive
        ? {
            home: Number.isFinite(homeScore) ? homeScore : 0,
            away: Number.isFinite(awayScore) ? awayScore : 0,
          }
        : { home: null, away: null },
  };
}

function mergeFixtures(espnFixtures, zafronixFixtures) {
  const seen = new Map();
  const merged = [];

  const keyFor = (f) => {
    const day = f.fixture?.date ? String(f.fixture.date).slice(0, 10) : "";
    return `${normalizeClubKey(f.teams?.home?.name)}__${normalizeClubKey(f.teams?.away?.name)}__${day}`;
  };

  for (const f of espnFixtures) {
    const k = keyFor(f);
    seen.set(k, f);
    merged.push(f);
  }

  for (const f of zafronixFixtures) {
    const k = keyFor(f);
    if (!seen.has(k)) {
      seen.set(k, f);
      merged.push(f);
    }
  }

  return merged;
}

function normalizeClubStandings(standingsPayload, comp, logoMap) {
  if (!standingsPayload) return [];

  if (standingsPayload.groups && typeof standingsPayload.groups === "object") {
    return Object.keys(standingsPayload.groups)
      .sort()
      .map((groupKey) => ({
        group: groupKey.startsWith("Group") ? groupKey : `Group ${groupKey}`,
        standings: mapStandingRows(standingsPayload.groups[groupKey], logoMap),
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
      standings: mapStandingRows(rows, logoMap),
    },
  ];
}

function normalizeEspnStandings(espnPayload, comp, logoMap) {
  const children = espnPayload?.children;
  if (!Array.isArray(children) || !children.length) return [];

  const statValue = (stats, name) => {
    const found = stats?.find((s) => s.name === name);
    return found && Number.isFinite(Number(found.value)) ? Number(found.value) : 0;
  };

  return children
    .filter((child) => Array.isArray(child?.standings?.entries) && child.standings.entries.length > 0)
    .map((child) => ({
      group: child.name || `${comp.name} Table`,
      standings: child.standings.entries
        .map((entry, index) => {
          const teamName = entry.team?.displayName ?? entry.team?.name ?? `Team ${index + 1}`;
          const stats = entry.stats ?? [];
          const logo =
            entry.team?.logos?.[0]?.href ??
            entry.team?.logo ??
            lookupLogo(logoMap, teamName);
          registerLogo(logoMap, teamName, logo);

          return {
            rank: statValue(stats, "rank") || index + 1,
            team: {
              id: clubSlugFromName(teamName),
              name: teamName,
              logo,
            },
            points: statValue(stats, "points"),
            goalsDiff: statValue(stats, "pointDifferential"),
            all: {
              played: statValue(stats, "gamesPlayed"),
              win: statValue(stats, "wins"),
              draw: statValue(stats, "ties"),
              lose: statValue(stats, "losses"),
              goals: {
                for: statValue(stats, "pointsFor"),
                against: statValue(stats, "pointsAgainst"),
              },
            },
          };
        })
        .sort((a, b) => a.rank - b.rank),
    }));
}

function mapStandingRows(rows, logoMap) {
  return rows.map((row, index) => {
    const teamName = row.team?.name ?? row.team ?? row.name ?? `Team ${index + 1}`;
    const goalsFor = row.goalsFor ?? row.gf ?? row.goals?.for ?? 0;
    const goalsAgainst = row.goalsAgainst ?? row.ga ?? row.goals?.against ?? 0;
    const goalDifference =
      row.goalDifference ?? row.gd ?? row.goalsDiff ?? goalsFor - goalsAgainst;

    return {
      rank: row.position ?? row.rank ?? index + 1,
      team: {
        id: clubSlugFromName(teamName),
        name: teamName,
        logo:
          row.crest ??
          row.logo ??
          row.team?.crest ??
          lookupLogo(logoMap, teamName),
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

async function fetchCompetitionData(comp) {
  const seasonsToTry =
    CLUB_SEASON === CLUB_FALLBACK_SEASON
      ? [CLUB_SEASON]
      : [CLUB_SEASON, CLUB_FALLBACK_SEASON];

  let activeSeason = CLUB_SEASON;
  let matchesRes = { data: null, fromDiskCache: false, rateLimited: false };

  if (comp.slug) {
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
  }

  const [teamsRes, standingsRes, espnScoreboard, espnTeams, espnStandings] = await Promise.all([
    comp.slug
      ? clubFetch(comp, `/teams?season=${activeSeason}`, `teams_${activeSeason}`)
      : Promise.resolve({ data: null, fromDiskCache: false, rateLimited: false }),
    comp.slug && comp.hasStandings
      ? clubFetch(
          comp,
          `/standings?season=${activeSeason}`,
          `standings_${activeSeason}`,
        )
      : Promise.resolve({ data: null, fromDiskCache: false, rateLimited: false }),
    espnFetch(comp, "scoreboard", "espn_scoreboard"),
    espnFetch(comp, "teams", "espn_teams"),
    comp.hasStandings
      ? espnFetch(comp, "standings", "espn_standings", { apiVersion: "v2" })
      : Promise.resolve(null),
  ]);

  const logoMap = buildLogoMap(teamsRes.data, espnTeams, espnScoreboard);
  const rawZafronixMatches = extractList(matchesRes.data, [
    "data",
    "matches",
    "response",
    "items",
  ]);
  const zafronixFixtures = rawZafronixMatches.map((m) =>
    normalizeZafronixMatch(m, comp, logoMap),
  );
  const espnFixtures = (espnScoreboard?.events ?? [])
    .map((ev) => normalizeEspnEvent(ev, comp, logoMap))
    .filter(Boolean);

  const fixtures = mergeFixtures(espnFixtures, zafronixFixtures);
  const zafronixStandings = normalizeClubStandings(standingsRes.data, comp, logoMap);
  const standings = zafronixStandings.length
    ? zafronixStandings
    : normalizeEspnStandings(espnStandings, comp, logoMap);

  return {
    id: comp.id,
    name: comp.name,
    shortName: comp.shortName,
    badge: comp.badge,
    logo: comp.logo ?? null,
    country: comp.country ?? null,
    category: comp.category,
    espnSlug: comp.espnSlug ?? null,
    season: activeSeason,
    fixtures,
    standings,
    fromDiskCache: matchesRes.fromDiskCache || standingsRes.fromDiskCache,
    rateLimited: matchesRes.rateLimited || standingsRes.rateLimited,
  };
}

export const getAllClubCompetitionsDataSafe = cache(async () => {
  const results = await Promise.all(
    CLUB_COMPETITIONS.map((comp) => fetchCompetitionData(comp)),
  );

  return {
    competitions: results,
    anyRateLimited: results.some((r) => r.rateLimited),
    anyFromDiskCache: results.some((r) => r.fromDiskCache),
  };
});

export const getCompetitionByIdSafe = cache(async (compId) => {
  const compDef = CLUB_COMPETITIONS.find((c) => c.id === compId);
  if (!compDef) return null;
  return fetchCompetitionData(compDef);
});

export const getClubMatchDetail = cache(async (compId, matchId) => {
  const { competitions } = await getAllClubCompetitionsDataSafe();
  const comp = competitions.find((c) => c.id === compId);
  if (!comp) return null;

  const decodedId = decodeURIComponent(String(matchId ?? "")).trim();
  const fixture = comp.fixtures.find(
    (f) => String(f.fixture?.id) === decodedId || String(f.fixture?.espnId) === decodedId,
  );
  if (!fixture) return null;

  let events = [];
  let statistics = [];

  const espnId =
    fixture.fixture?.espnId ??
    (decodedId.startsWith("espn-") ? decodedId.replace("espn-", "") : null);

  if (espnId && comp.espnSlug) {
    const summary = await espnFetch(
      { id: comp.id, espnSlug: comp.espnSlug },
      `summary?event=${espnId}`,
      `espn_summary_${espnId}`,
      { revalidate: 60 },
    );

    if (summary) {
      const boxTeams = summary.boxscore?.teams ?? [];
      statistics = boxTeams.map((bt) => ({
        team: {
          name: bt.team?.displayName ?? bt.team?.name,
          logo: bt.team?.logo ?? null,
        },
        statistics: (bt.statistics ?? []).map((s) => ({
          type: s.label ?? s.name,
          value: s.displayValue ?? "-",
        })),
      }));

      const keyEvents = summary.keyEvents ?? [];
      events = keyEvents.map((ke) => ({
        time: { elapsed: ke.clock?.displayValue?.replace("'", "") ?? "" },
        team: { name: ke.team?.displayName ?? "" },
        player: { name: ke.participants?.[0]?.athlete?.displayName ?? ke.text ?? "" },
        type: ke.type?.text?.toLowerCase().includes("card")
          ? "Card"
          : ke.scoringPlay
            ? "Goal"
            : "Event",
        detail: ke.type?.text ?? "",
      }));
    }
  }

  return {
    comp: {
      id: comp.id,
      name: comp.name,
      shortName: comp.shortName,
      country: comp.country,
    },
    fixture,
    events,
    statistics,
  };
});

export const getClubTeamProfile = cache(async (teamSlug) => {
  const decodedName = decodeURIComponent(String(teamSlug ?? "")).trim();
  if (!decodedName) return null;

  const targetKey = normalizeClubKey(decodedName);
  const { competitions } = await getAllClubCompetitionsDataSafe();

  let displayName = decodedName;
  let logo = null;
  const compEntries = [];
  const upcoming = [];
  const results = [];

  for (const comp of competitions) {
    let inComp = false;
    let standingRow = null;

    for (const group of comp.standings ?? []) {
      const found = (group.standings ?? []).find(
        (r) =>
          r.team?.name === decodedName ||
          normalizeClubKey(r.team?.name) === targetKey,
      );
      if (found) {
        inComp = true;
        standingRow = { group: group.group, ...found };
        displayName = found.team.name;
        if (!logo && found.team.logo) logo = found.team.logo;
        break;
      }
    }

    const teamMatches = (comp.fixtures ?? []).filter((f) => {
      const hKey = normalizeClubKey(f.teams?.home?.name);
      const aKey = normalizeClubKey(f.teams?.away?.name);
      return (
        f.teams?.home?.name === decodedName ||
        f.teams?.away?.name === decodedName ||
        (targetKey && (hKey === targetKey || aKey === targetKey))
      );
    });

    if (teamMatches.length > 0) {
      inComp = true;
      for (const m of teamMatches) {
        const isHome =
          m.teams?.home?.name === decodedName ||
          normalizeClubKey(m.teams?.home?.name) === targetKey;
        const side = isHome ? m.teams.home : m.teams.away;
        if (side?.name) displayName = side.name;
        if (!logo && side?.logo) logo = side.logo;

        if (m.fixture?.status?.short === "FT") {
          results.push({ comp, fixture: m });
        } else {
          upcoming.push({ comp, fixture: m });
        }
      }
    }

    if (inComp) {
      compEntries.push({
        id: comp.id,
        name: comp.name,
        shortName: comp.shortName,
        category: comp.category,
        standingRow,
        matchCount: teamMatches.length,
      });
    }
  }

  if (!compEntries.length) return null;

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

  return {
    name: displayName,
    slug: clubSlugFromName(displayName),
    logo,
    competitions: compEntries,
    upcoming,
    results,
  };
});

export const getAllClubsDirectorySafe = cache(async () => {
  const { competitions } = await getAllClubCompetitionsDataSafe();
  const byKey = new Map();

  const registerClub = (team, comp) => {
    const name = team?.name;
    if (!name || name === "TBD") return;
    const key = normalizeClubKey(name);
    if (!key) return;

    let entry = byKey.get(key);
    if (!entry) {
      entry = {
        name,
        slug: clubSlugFromName(name),
        logo: team.logo ?? null,
        competitions: [],
        compIds: new Set(),
      };
      byKey.set(key, entry);
    }
    if (!entry.logo && team.logo) {
      entry.logo = team.logo;
    }
    if (!entry.compIds.has(comp.id)) {
      entry.compIds.add(comp.id);
      entry.competitions.push({ id: comp.id, shortName: comp.shortName });
    }
  };

  for (const comp of competitions) {
    for (const group of comp.standings ?? []) {
      for (const row of group.standings ?? []) {
        registerClub(row.team, comp);
      }
    }
    for (const f of comp.fixtures ?? []) {
      registerClub(f.teams?.home, comp);
      registerClub(f.teams?.away, comp);
    }
  }

  const clubs = [...byKey.values()]
    .map(({ compIds, ...rest }) => rest)
    .sort((a, b) => a.name.localeCompare(b.name));

  const leagues = competitions
    .filter((c) => clubs.some((cl) => cl.competitions.some((x) => x.id === c.id)))
    .map((c) => ({ id: c.id, shortName: c.shortName }));

  return { clubs, leagues };
});
