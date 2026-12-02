import { notFound } from "next/navigation";
import { getClubTeamProfile } from "@/lib/clubApi";
import { ClubTeamProfileClient } from "@/components/club/ClubTeamProfileClient";

export const revalidate = 43200;

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const name = decodeURIComponent(String(slug ?? "")).trim() || "Club Profile";
  return {
    title: `${name} — Fixtures, Results & Standings`,
    description: `View ${name} upcoming fixtures, recent results, and standings across all competitions on Football Fiver.`,
    alternates: { canonical: `/club/team/${slug}` },
  };
}

export default async function ClubTeamPage({ params }) {
  const { slug } = await params;
  const profile = await getClubTeamProfile(slug);

  if (!profile) notFound();

  return <ClubTeamProfileClient profile={profile} />;
}
