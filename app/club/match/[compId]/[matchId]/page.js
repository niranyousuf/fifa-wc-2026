import { notFound } from "next/navigation";
import { getClubMatchDetail } from "@/lib/clubApi";
import { ClubMatchDetailClient } from "@/components/club/ClubMatchDetailClient";

export const revalidate = 60;

export default async function ClubMatchPage({ params }) {
  const { compId, matchId } = await params;
  const data = await getClubMatchDetail(compId, matchId);

  if (!data) notFound();

  return <ClubMatchDetailClient data={data} />;
}
