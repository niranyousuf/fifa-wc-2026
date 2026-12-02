import { ClubFootballHub } from "@/components/home/ClubFootballHub";
import { DailySportsNews } from "@/components/home/DailySportsNews";
import { getAllClubCompetitionsDataSafe } from "@/lib/clubApi";
import { getActiveMajorTournament } from "@/lib/competitions";
import { getDailySportsNewsSafe } from "@/lib/sportsNews";

export const revalidate = 43200;

export const metadata = {
  title: "Home | Club Football & World Cup 2026 Hub",
  description:
    "Top 5 European leagues, UEFA Champions League, Europa League, Conference League, daily football news, and archived FIFA World Cup 2026 hub.",
};

export default async function HomePage() {
  const [{ competitions, anyRateLimited }, news] = await Promise.all([
    getAllClubCompetitionsDataSafe(),
    getDailySportsNewsSafe(),
  ]);
  const activeTournament = getActiveMajorTournament();

  return (
    <div className="space-y-12">
      <ClubFootballHub
        competitions={competitions}
        activeTournament={activeTournament}
        anyRateLimited={anyRateLimited}
      />
      <DailySportsNews articles={news} />
    </div>
  );
}
