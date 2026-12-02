import { FavoritesPageClient } from "@/components/favorites/FavoritesPageClient";
import { getHubDataSafe } from "@/lib/api";
import {
  getAllClubsDirectorySafe,
  getAllClubCompetitionsDataSafe,
} from "@/lib/clubApi";
import { getTeamsRanked } from "@/lib/teamsRanked";

export const revalidate = 43200;

export const metadata = {
  title: "Favorites | Clubs & Countries",
  description: "Your starred clubs and nations — upcoming matches, results, and standings.",
};

export default async function FavoritesPage() {
  const [{ fixtures }, teams, clubDir, clubData] = await Promise.all([
    getHubDataSafe(),
    getTeamsRanked().catch(() => []),
    getAllClubsDirectorySafe().catch(() => ({ clubs: [] })),
    getAllClubCompetitionsDataSafe().catch(() => ({ competitions: [] })),
  ]);

  return (
    <FavoritesPageClient
      fixtures={fixtures}
      teams={teams}
      clubs={clubDir.clubs}
      competitions={clubData.competitions}
    />
  );
}
