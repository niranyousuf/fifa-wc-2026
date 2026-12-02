import { notFound } from "next/navigation";
import { getClubMatchDetail } from "@/lib/clubApi";
import { ClubMatchDetailClient } from "@/components/club/ClubMatchDetailClient";

export const revalidate = 60;

export async function generateMetadata({ params }) {
  const { compId, matchId } = await params;
  const data = await getClubMatchDetail(compId, matchId).catch(() => null);
  if (!data) return { title: "Match Details" };

  const home = data.fixture?.teams?.home?.name ?? "Home";
  const away = data.fixture?.teams?.away?.name ?? "Away";
  return {
    title: `${home} vs ${away} (${data.comp.shortName})`,
    description: `Match events, statistics, and scoreline for ${home} vs ${away} in ${data.comp.name}.`,
  };
}

export default async function ClubMatchPage({ params }) {
  const { compId, matchId } = await params;
  const data = await getClubMatchDetail(compId, matchId);

  if (!data) notFound();

  return <ClubMatchDetailClient data={data} />;
}
