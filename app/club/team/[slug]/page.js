import { notFound } from "next/navigation";
import { getClubTeamProfile } from "@/lib/clubApi";
import { ClubTeamProfileClient } from "@/components/club/ClubTeamProfileClient";

export const revalidate = 43200;

export default async function ClubTeamPage({ params }) {
  const { slug } = await params;
  const profile = await getClubTeamProfile(slug);

  if (!profile) notFound();

  return <ClubTeamProfileClient profile={profile} />;
}
