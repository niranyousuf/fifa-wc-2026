import { notFound } from "next/navigation";
import { CompetitionDetailClient } from "@/components/competition/CompetitionDetailClient";
import { getCompetitionByIdSafe } from "@/lib/clubApi";
import { CLUB_COMPETITIONS } from "@/lib/competitions";

export const revalidate = 43200;

export async function generateMetadata({ params }) {
  const { id } = await params;
  const comp = CLUB_COMPETITIONS.find((c) => c.id === id);
  if (!comp) return { title: "Competition Not Found" };

  return {
    title: `${comp.name} — Fixtures, Results & Standings`,
    description: `Follow ${comp.name} upcoming fixtures, latest match results, and standings table on Football Fiver.`,
    alternates: { canonical: `/competition/${comp.id}` },
  };
}

export default async function CompetitionPage({ params }) {
  const { id } = await params;
  const comp = await getCompetitionByIdSafe(id);

  if (!comp) notFound();

  return <CompetitionDetailClient comp={comp} />;
}
