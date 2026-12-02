"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { ClubBadge } from "@/components/home/ClubBadge";
import { LocalKickoffDateTime } from "@/components/LocalKickoffDateTime";
import { MatchEvents } from "@/components/MatchEvents";
import { MatchStats } from "@/components/MatchStats";
import { Badge } from "@/components/ui/badge";
import { TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export function ClubMatchDetailClient({ data }) {
  const [tab, setTab] = useState("events");
  const { comp, fixture, events = [], statistics = [] } = data;
  const home = fixture.teams.home;
  const away = fixture.teams.away;
  const finished = fixture.fixture.status.short === "FT";
  const isLive = fixture.fixture.status.short === "LIVE";

  return (
    <div className="space-y-8">
      <Link
        href="/"
        className="inline-flex items-center gap-2 text-sm text-[hsl(var(--muted-foreground))] hover:text-[hsl(var(--foreground))]"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Club Hub
      </Link>

      <section className="rounded-2xl border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-4 sm:p-6 md:p-8">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="outline">{comp.name}</Badge>
            {fixture.league?.round && (
              <Badge variant="muted">{fixture.league.round}</Badge>
            )}
          </div>
          <Badge variant={isLive ? "default" : "muted"}>
            {fixture.fixture.status.long}
          </Badge>
        </div>

        <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3 sm:gap-6">
          <Link
            href={`/club/team/${home.id}`}
            className="group flex flex-col items-center gap-2 text-center sm:flex-row sm:justify-start sm:text-left"
          >
            <ClubBadge name={home.name} logo={home.logo} size="lg" />
            <span className="font-display text-lg tracking-wide group-hover:text-wc-accent sm:text-2xl">
              {home.name}
            </span>
          </Link>

          <div className="text-center">
            {finished || isLive ? (
              <p className="font-sans text-3xl tabular-nums tracking-wider text-wc-accent sm:text-5xl">
                {fixture.goals?.home ?? 0}
                <span className="mx-1 text-[hsl(var(--muted-foreground))]">-</span>
                {fixture.goals?.away ?? 0}
              </p>
            ) : (
              <p className="font-sans text-xl text-[hsl(var(--muted-foreground))] sm:text-3xl">
                VS
              </p>
            )}
            {fixture.fixture.date && (
              <p className="mt-1.5 text-xs text-[hsl(var(--muted-foreground))] sm:text-sm">
                <LocalKickoffDateTime date={fixture.fixture.date} />
              </p>
            )}
          </div>

          <Link
            href={`/club/team/${away.id}`}
            className="group flex flex-col-reverse items-center gap-2 text-center sm:flex-row sm:justify-end sm:text-right"
          >
            <span className="font-display text-lg tracking-wide group-hover:text-wc-accent sm:text-2xl">
              {away.name}
            </span>
            <ClubBadge name={away.name} logo={away.logo} size="lg" />
          </Link>
        </div>

        {fixture.fixture.venue?.name && (
          <p className="mt-5 text-center text-xs text-[hsl(var(--muted-foreground))] sm:text-sm">
            {fixture.fixture.venue.name}
            {fixture.fixture.venue.city ? `, ${fixture.fixture.venue.city}` : ""}
          </p>
        )}
      </section>

      <div className="space-y-4">
        <TabsList>
          <TabsTrigger active={tab === "events"} onClick={() => setTab("events")}>
            Match Events
          </TabsTrigger>
          <TabsTrigger active={tab === "stats"} onClick={() => setTab("stats")}>
            Match Stats
          </TabsTrigger>
        </TabsList>

        <TabsContent active={tab === "events"}>
          <MatchEvents events={events} />
        </TabsContent>
        <TabsContent active={tab === "stats"}>
          <MatchStats statistics={statistics} />
        </TabsContent>
      </div>
    </div>
  );
}
