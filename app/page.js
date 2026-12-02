import { ClubFootballHub } from "@/components/home/ClubFootballHub";
import { getAllClubCompetitionsDataSafe } from "@/lib/clubApi";
import { getActiveMajorTournament } from "@/lib/competitions";

export const revalidate = 43200;

export const metadata = {
  title: "Home | Club Football & World Cup 2026 Hub",
  description:
    "Top 5 European leagues, UEFA Champions League, Europa League, Conference League, and archived FIFA World Cup 2026 hub.",
};

export default async function HomePage() {
  const { competitions, anyRateLimited } =
    await getAllClubCompetitionsDataSafe();
  const activeTournament = getActiveMajorTournament();

  return (
    <ClubFootballHub
      competitions={competitions}
      activeTournament={activeTournament}
      anyRateLimited={anyRateLimited}
    />
  );
}
