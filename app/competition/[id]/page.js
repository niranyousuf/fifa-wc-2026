import { notFound } from "next/navigation";
import { CompetitionDetailClient } from "@/components/competition/CompetitionDetailClient";
import { getCompetitionByIdSafe } from "@/lib/clubApi";

export const revalidate = 43200;

export default async function CompetitionPage({ params }) {
  const { id } = await params;
  const comp = await getCompetitionByIdSafe(id);

  if (!comp) notFound();

  return <CompetitionDetailClient comp={comp} />;
}
