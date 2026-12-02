import { TeamsDirectoryClient } from "@/components/teams/TeamsDirectoryClient";
import { getAllClubsDirectorySafe } from "@/lib/clubApi";
import { getRankingsMeta, getTeamsRanked } from "@/lib/teamsRanked";

export const revalidate = 43200;

export const metadata = {
  title: "Teams | Club & World Cup 2026",
  description:
    "Browse club teams across Top 5 leagues and UEFA, plus all FIFA World Cup 2026 national squads.",
};

export default async function TeamsPage() {
  const [countriesResult, clubsResult] = await Promise.all([
    getTeamsRanked().catch(() => []),
    getAllClubsDirectorySafe().catch(() => ({ clubs: [], leagues: [] })),
  ]);

  const { updated } = getRankingsMeta();

  return (
    <TeamsDirectoryClient
      clubs={clubsResult.clubs}
      leagues={clubsResult.leagues}
      countries={countriesResult}
      rankingsUpdated={updated}
    />
  );
}
