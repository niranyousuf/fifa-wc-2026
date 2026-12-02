#!/usr/bin/env node
/**
 * Fetches Zafronix club competition caches (Top 5 leagues + UCL/UEL/UECL)
 * into data/api-cache/clubs/{id}/. Pass --wc to also refresh archived WC 2026 data.
 *
 * Keys: process.env.ZAFRONIX_API_KEY(S) (CI/Vercel) or .env.local (local dev).
 */
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const envPath = path.join(root, ".env.local");
const year = process.env.WC_YEAR || "2026";
const clubSeason = process.env.CLUB_SEASON || "2026";
const clubFallbackSeason = "2025";
const wcBase = "https://api.zafronix.com/fifa/worldcup/v1";
const wcPaths = [
  `/teams?tournament=${year}`,
  `/standings?year=${year}`,
  `/matches?year=${year}`,
];

const clubCompetitions = [
  { id: "ucl", slug: "uefa/championsleague", hasStandings: true },
  { id: "uel", slug: "uefa/europaleague", hasStandings: true },
  { id: "uecl", slug: "uefa/conferenceleague", hasStandings: true },
  { id: "epl", slug: "england/premierleague", hasStandings: true },
  { id: "laliga", slug: "spain/laliga", hasStandings: true },
  { id: "seriea", slug: "italy/seriea", hasStandings: true },
  { id: "bundesliga", slug: "germany/bundesliga", hasStandings: true },
  { id: "ligue1", slug: "france/ligue1", hasStandings: true },
];

const cacheDir = path.join(root, "data", "api-cache");

function cacheFileRelPath(apiPath) {
  const clean = apiPath.replace(/^\//, "");
  const [segment, query = ""] = clean.split("?");
  const params = new URLSearchParams(query);
  const label =
    params.get("year") ??
    params.get("tournament") ??
    params.get("id") ??
    "index";

  return path.join(segment, `${label}.json`);
}

function keysFromEnv() {
  const keys = [];

  if (process.env.ZAFRONIX_API_KEYS) {
    for (const part of process.env.ZAFRONIX_API_KEYS.split(",")) {
      const trimmed = part.trim();
      if (trimmed) keys.push(trimmed);
    }
  }

  const primary = process.env.ZAFRONIX_API_KEY?.trim();
  if (primary && !keys.includes(primary)) {
    keys.unshift(primary);
  }

  return [...new Set(keys)];
}

function keysFromEnvFile() {
  if (!fs.existsSync(envPath)) {
    return [];
  }

  const env = fs.readFileSync(envPath, "utf8");
  const keys = [];

  const listMatch = env.match(/ZAFRONIX_API_KEYS=(.+)/);
  if (listMatch?.[1]) {
    for (const part of listMatch[1].split(",")) {
      const trimmed = part.trim();
      if (trimmed) keys.push(trimmed);
    }
  }

  const primaryMatch = env.match(/ZAFRONIX_API_KEY=(.+)/);
  const primary = primaryMatch?.[1]?.trim();
  if (primary && !keys.includes(primary)) {
    keys.unshift(primary);
  }

  return [...new Set(keys)];
}

function loadApiKeys() {
  const keys = keysFromEnv().length ? keysFromEnv() : keysFromEnvFile();

  if (!keys.length) {
    throw new Error(
      "Set ZAFRONIX_API_KEY or ZAFRONIX_API_KEYS in the environment or .env.local",
    );
  }

  return keys;
}

async function fetchJson(apiKeys, url, { allowNotFound = false } = {}) {
  let lastStatus = 0;

  for (let index = 0; index < apiKeys.length; index += 1) {
    const apiKey = apiKeys[index];
    let response;
    try {
      response = await fetch(url, {
        headers: { "X-API-Key": apiKey },
      });
    } catch (error) {
      throw new Error(`${url} network error: ${error?.message ?? "fetch failed"}`);
    }

    if (response.ok) {
      return response.json();
    }

    lastStatus = response.status;

    if (allowNotFound && response.status === 404) {
      return null;
    }

    if (response.status === 429 || response.status === 401 || response.status === 403) {
      const retryAfter = response.headers.get("retry-after");
      console.warn(
        `  key ${index + 1}/${apiKeys.length} → ${response.status}${retryAfter ? ` (retry-after: ${retryAfter}s)` : ""}, trying next…`,
      );
      continue;
    }

    break;
  }

  throw new Error(`${url} failed: ${lastStatus || "unknown"} (all keys tried)`);
}

function writeJsonCache(filePath, data) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(
    filePath,
    JSON.stringify({ savedAt: Date.now(), data }, null, 2),
  );
}

const softFail = process.argv.includes("--soft");
const includeWc = process.argv.includes("--wc");

async function warmClubCompetitions(apiKeys) {
  const seasons =
    clubSeason === clubFallbackSeason
      ? [clubSeason]
      : [clubSeason, clubFallbackSeason];

  for (const comp of clubCompetitions) {
    const base = `https://api.zafronix.com/${comp.slug}/v1`;
    let activeSeason = clubSeason;
    let matchesData = null;

    for (const s of seasons) {
      try {
        const res = await fetchJson(apiKeys, `${base}/matches?season=${s}`, {
          allowNotFound: true,
        });
        const list = Array.isArray(res)
          ? res
          : res?.data ?? res?.matches ?? res?.response ?? [];
        if (list.length > 0) {
          activeSeason = s;
          matchesData = res;
          break;
        }
      } catch (err) {
        if (!softFail) throw err;
        console.warn(`  [${comp.id}] matches season=${s}: ${err.message}`);
      }
    }

    if (matchesData) {
      writeJsonCache(
        path.join(cacheDir, "clubs", comp.id, `matches_${activeSeason}.json`),
        matchesData,
      );
      console.log(`  [${comp.id}] matches (${activeSeason}) → ok`);
    }

    const extra = [
      { key: `teams_${activeSeason}`, path: `/teams?season=${activeSeason}` },
      ...(comp.hasStandings
        ? [{ key: `standings_${activeSeason}`, path: `/standings?season=${activeSeason}` }]
        : []),
    ];

    for (const item of extra) {
      try {
        const data = await fetchJson(apiKeys, `${base}${item.path}`, {
          allowNotFound: true,
        });
        if (data) {
          writeJsonCache(
            path.join(cacheDir, "clubs", comp.id, `${item.key}.json`),
            data,
          );
          console.log(`  [${comp.id}] ${item.key} → ok`);
        }
      } catch (err) {
        if (!softFail) throw err;
        console.warn(`  [${comp.id}] ${item.key}: ${err.message}`);
      }
    }
  }
}

async function main() {
  const apiKeys = loadApiKeys();
  console.log(`Using ${apiKeys.length} API key(s)\n`);
  fs.mkdirSync(cacheDir, { recursive: true });

  console.log("Warming club competitions (Top 5 + UEFA)…");
  await warmClubCompetitions(apiKeys);

  if (includeWc) {
    console.log("\nWarming archived World Cup 2026 endpoints…");
    for (const apiPath of wcPaths) {
      process.stdout.write(`Fetching ${apiPath}… `);
      const data = await fetchJson(apiKeys, `${wcBase}${apiPath}`);
      const relativePath = cacheFileRelPath(apiPath);
      writeJsonCache(path.join(cacheDir, relativePath), data);
      console.log("ok →", relativePath);
    }
  }

  console.log(
    "\nCache warmed (12h TTL). Push triggers a Vercel deploy with bundled fallback data.",
  );
}

main().catch((error) => {
  console.error(error.message);
  console.error(
    "\nIf you see 429, wait for quota reset or use a new API key from https://api.zafronix.com/signup",
  );
  if (softFail) {
    console.warn("\n--soft: continuing build with existing data/api-cache/ files.");
    process.exit(0);
  }
  process.exit(1);
});
