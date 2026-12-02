/**
 * Club & major tournament definitions for Zafronix API (https://api.zafronix.com/specs).
 * Current European club season in Dec 2026 is 2026 (2026/27).
 */

export const CLUB_SEASON = process.env.CLUB_SEASON || "2026";
export const CLUB_FALLBACK_SEASON = "2025";

export const CLUB_COMPETITIONS = [
  {
    id: "ucl",
    name: "UEFA Champions League",
    shortName: "Champions League",
    badge: "UCL",
    slug: "uefa/championsleague",
    category: "uefa",
    hasStandings: true,
    hasBracket: true,
  },
  {
    id: "uel",
    name: "UEFA Europa League",
    shortName: "Europa League",
    badge: "UEL",
    slug: "uefa/europaleague",
    category: "uefa",
    hasStandings: true,
    hasBracket: true,
  },
  {
    id: "uecl",
    name: "UEFA Conference League",
    shortName: "Conference League",
    badge: "UECL",
    slug: "uefa/conferenceleague",
    category: "uefa",
    hasStandings: true,
    hasBracket: true,
  },
  {
    id: "epl",
    name: "Premier League",
    shortName: "Premier League",
    badge: "EPL",
    country: "England",
    slug: "england/premierleague",
    category: "top5",
    hasStandings: true,
    hasBracket: false,
  },
  {
    id: "laliga",
    name: "LaLiga",
    shortName: "LaLiga",
    badge: "LaLiga",
    country: "Spain",
    slug: "spain/laliga",
    category: "top5",
    hasStandings: true,
    hasBracket: false,
  },
  {
    id: "seriea",
    name: "Serie A",
    shortName: "Serie A",
    badge: "Serie A",
    country: "Italy",
    slug: "italy/seriea",
    category: "top5",
    hasStandings: true,
    hasBracket: false,
  },
  {
    id: "bundesliga",
    name: "Bundesliga",
    shortName: "Bundesliga",
    badge: "Bundesliga",
    country: "Germany",
    slug: "germany/bundesliga",
    category: "top5",
    hasStandings: true,
    hasBracket: false,
  },
  {
    id: "ligue1",
    name: "Ligue 1",
    shortName: "Ligue 1",
    badge: "Ligue 1",
    country: "France",
    slug: "france/ligue1",
    category: "top5",
    hasStandings: true,
    hasBracket: false,
  },
];

/**
 * Major tournaments that automatically surface on the home page when active.
 * Outside active windows, the home page highlights the archived WC 2026 Hub.
 */
export const MAJOR_TOURNAMENTS = [
  {
    id: "fifa-worldcup-2026",
    title: "FIFA World Cup 2026",
    subtitle: "Tournament completed — browse full final standings, results, and knockout bracket.",
    href: "/hub",
    ctaLabel: "Open WC 2026 Archive",
    startDate: "2026-06-11",
    endDate: "2026-07-19",
  },
  {
    id: "fifa-womens-wc-2027",
    title: "FIFA Women's World Cup 2027",
    subtitle: "Major international tournament coverage.",
    href: "/hub",
    ctaLabel: "View Tournament",
    startDate: "2027-06-24",
    endDate: "2027-07-25",
  },
  {
    id: "uefa-euro-2028",
    title: "UEFA Euro 2028",
    subtitle: "European Championship live fixtures, groups, and knockout bracket.",
    href: "/hub",
    ctaLabel: "View Euro 2028",
    startDate: "2028-06-09",
    endDate: "2028-07-09",
  },
];

export function getActiveMajorTournament(now = new Date()) {
  const today = now.toISOString().slice(0, 10);
  return (
    MAJOR_TOURNAMENTS.find(
      (t) => today >= t.startDate && today <= t.endDate,
    ) ?? null
  );
}
