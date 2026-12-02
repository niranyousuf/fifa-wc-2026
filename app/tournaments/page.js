import { TournamentsOverviewClient } from "@/components/tournaments/TournamentsOverviewClient";
import { getAllClubCompetitionsDataSafe } from "@/lib/clubApi";

export const revalidate = 43200;

export const metadata = {
  title: "Tournaments | Top 5 Leagues, UEFA & Cups",
  description:
    "Top 5 standings snapshot for Premier League, LaLiga, Serie A, Bundesliga, Ligue 1, UEFA competitions, and domestic cups.",
};

export default async function TournamentsPage() {
  const { competitions } = await getAllClubCompetitionsDataSafe();

  return <TournamentsOverviewClient competitions={competitions} />;
}
