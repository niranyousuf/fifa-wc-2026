import "server-only";

import fs from "fs";
import path from "path";
import { cache } from "react";
import { CACHE_MAX_STALE_MS, CACHE_REVALIDATE_SECONDS } from "@/lib/cacheConfig";

const NEWS_CACHE_FILE = path.join(
  process.cwd(),
  "data",
  "api-cache",
  "news",
  "daily_news.json",
);

let memoryNewsCache = null;

function decodeHtmlEntities(str = "") {
  return str
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/<[^>]+>/g, "")
    .trim();
}

function extractTag(block, tag) {
  const regex = new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, "i");
  const match = block.match(regex);
  return match ? decodeHtmlEntities(match[1]) : "";
}

function safeHttpUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== "string") return null;
  try {
    const parsed = new URL(rawUrl.trim());
    return parsed.protocol === "https:" || parsed.protocol === "http:"
      ? parsed.toString()
      : null;
  } catch {
    return null;
  }
}

function extractRssImage(block) {
  const mediaMatch = block.match(/<media:thumbnail[^>]+url=["']([^"']+)["']/i);
  if (mediaMatch?.[1]) return safeHttpUrl(mediaMatch[1]);

  const mediaContentMatch = block.match(/<media:content[^>]+url=["']([^"']+)["']/i);
  if (mediaContentMatch?.[1]) return safeHttpUrl(mediaContentMatch[1]);

  const enclosureMatch = block.match(/<enclosure[^>]+url=["']([^"']+)["']/i);
  if (enclosureMatch?.[1]) return safeHttpUrl(enclosureMatch[1]);

  return null;
}

function parseRssItems(xml, source) {
  if (!xml) return [];
  const items = [];
  const itemMatches = xml.match(/<item\b[\s\S]*?<\/item>/gi) ?? [];

  for (const block of itemMatches.slice(0, 10)) {
    const title = extractTag(block, "title");
    const url = safeHttpUrl(extractTag(block, "link"));
    const summary = extractTag(block, "description");
    const pubDate = extractTag(block, "pubDate");
    const image = extractRssImage(block);

    if (!title || !url) continue;

    items.push({
      id: `${source.toLowerCase().replace(/\s+/g, "-")}-${Buffer.from(url).toString("base64").slice(0, 12)}`,
      title,
      summary,
      url,
      image,
      source,
      publishedAt: pubDate ? new Date(pubDate).toISOString() : null,
    });
  }

  return items;
}

async function fetchEspnNews(endpoint, sourceLabel = "ESPN FC") {
  try {
    const res = await fetch(
      `https://site.api.espn.com/apis/site/v2/sports/soccer/${endpoint}`,
      { next: { revalidate: CACHE_REVALIDATE_SECONDS } },
    );
    if (!res.ok) return [];
    const data = await res.json();
    const articles = data?.articles ?? [];

    return articles
      .filter((a) => a?.headline && a?.links?.web?.href)
      .map((a) => ({
        id: `espn-${a.id ?? Buffer.from(a.links.web.href).toString("base64").slice(0, 12)}`,
        title: a.headline,
        summary: a.description ?? "",
        url: a.links.web.href,
        image: a.images?.[0]?.url ?? null,
        source: sourceLabel,
        publishedAt: a.published ?? null,
      }));
  } catch {
    return [];
  }
}

async function fetchRssNews(url, source) {
  try {
    const res = await fetch(url, {
      next: { revalidate: CACHE_REVALIDATE_SECONDS },
    });
    if (!res.ok) return [];
    const xml = await res.text();
    return parseRssItems(xml, source);
  } catch {
    return [];
  }
}

function readNewsDisk() {
  try {
    if (!fs.existsSync(NEWS_CACHE_FILE)) return null;
    const stat = fs.statSync(NEWS_CACHE_FILE);
    const parsed = JSON.parse(fs.readFileSync(NEWS_CACHE_FILE, "utf8"));
    return {
      data: parsed.data,
      savedAt: parsed.savedAt ?? stat.mtimeMs,
    };
  } catch {
    return null;
  }
}

function writeNewsDisk(items) {
  try {
    fs.mkdirSync(path.dirname(NEWS_CACHE_FILE), { recursive: true });
    fs.writeFileSync(
      NEWS_CACHE_FILE,
      JSON.stringify({ savedAt: Date.now(), data: items }, null, 2),
    );
  } catch {
    // Best-effort on serverless environments.
  }
}

export const getDailySportsNewsSafe = cache(async () => {
  const now = Date.now();
  const maxAgeMs = CACHE_REVALIDATE_SECONDS * 1000;

  if (memoryNewsCache && now < memoryNewsCache.freshUntil) {
    return memoryNewsCache.data;
  }

  const disk = readNewsDisk();
  if (disk && now - disk.savedAt <= maxAgeMs && Array.isArray(disk.data)) {
    memoryNewsCache = {
      data: disk.data,
      freshUntil: now + maxAgeMs,
    };
    return disk.data;
  }

  const [espnAll, espnUcl, bbc, sky] = await Promise.all([
    fetchEspnNews("all/news", "ESPN FC"),
    fetchEspnNews("uefa.champions/news", "ESPN FC"),
    fetchRssNews("https://feeds.bbci.co.uk/sport/football/rss.xml", "BBC Sport"),
    fetchRssNews("https://www.skysports.com/rss/12040", "Sky Sports"),
  ]);

  const seenUrls = new Set();
  const seenTitles = new Set();
  const merged = [];

  for (const item of [...espnAll, ...espnUcl, ...bbc, ...sky]) {
    const normTitle = item.title.toLowerCase().trim();
    if (seenUrls.has(item.url) || seenTitles.has(normTitle)) continue;
    seenUrls.add(item.url);
    seenTitles.add(normTitle);
    merged.push(item);
  }

  merged.sort((a, b) => {
    const tA = a.publishedAt ? new Date(a.publishedAt).getTime() : 0;
    const tB = b.publishedAt ? new Date(b.publishedAt).getTime() : 0;
    return tB - tA;
  });

  const finalItems = merged.slice(0, 15);

  if (finalItems.length > 0) {
    memoryNewsCache = {
      data: finalItems,
      freshUntil: now + maxAgeMs,
    };
    writeNewsDisk(finalItems);
    return finalItems;
  }

  if (disk && now - disk.savedAt <= CACHE_MAX_STALE_MS && Array.isArray(disk.data)) {
    return disk.data;
  }

  return [];
});
