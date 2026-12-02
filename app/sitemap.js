import { CLUB_COMPETITIONS } from "@/lib/competitions";
import { getSiteUrl } from "@/lib/siteUrl";

export default function sitemap() {
  const siteUrl = getSiteUrl();
  const now = new Date();

  const staticRoutes = [
    { path: "", changeFrequency: "hourly", priority: 1.0 },
    { path: "/tournaments", changeFrequency: "daily", priority: 0.9 },
    { path: "/teams", changeFrequency: "daily", priority: 0.9 },
    { path: "/favorites", changeFrequency: "weekly", priority: 0.6 },
    { path: "/hub", changeFrequency: "weekly", priority: 0.8 },
    { path: "/simulator", changeFrequency: "monthly", priority: 0.6 },
    { path: "/about", changeFrequency: "monthly", priority: 0.5 },
    { path: "/privacy", changeFrequency: "yearly", priority: 0.3 },
  ];

  const competitionRoutes = CLUB_COMPETITIONS.map((comp) => ({
    url: `${siteUrl}/competition/${comp.id}`,
    lastModified: now,
    changeFrequency: "daily",
    priority: 0.85,
  }));

  return [
    ...staticRoutes.map((r) => ({
      url: `${siteUrl}${r.path}`,
      lastModified: now,
      changeFrequency: r.changeFrequency,
      priority: r.priority,
    })),
    ...competitionRoutes,
  ];
}
