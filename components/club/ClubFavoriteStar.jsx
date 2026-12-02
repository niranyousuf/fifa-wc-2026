"use client";

import { Star } from "lucide-react";
import { useFavoriteTeams } from "@/components/FavoriteTeamsProvider";
import { cn } from "@/lib/utils";

const sizeClasses = {
  sm: { button: "h-7 w-7", icon: "h-3.5 w-3.5" },
  md: { button: "h-8 w-8", icon: "h-4 w-4" },
};

export function ClubFavoriteStar({ clubSlug, clubName, size = "md" }) {
  const { hydrated, isFavoriteClub, toggleFavoriteClub } = useFavoriteTeams();
  const classes = sizeClasses[size] ?? sizeClasses.md;
  const active = hydrated && isFavoriteClub(clubSlug);

  return (
    <button
      type="button"
      onClick={(event) => {
        event.preventDefault();
        event.stopPropagation();
        toggleFavoriteClub(clubSlug);
      }}
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-md text-[hsl(var(--muted-foreground))] transition-colors hover:bg-[hsl(var(--muted))] hover:text-wc-accent",
        classes.button,
      )}
      aria-pressed={active}
      aria-label={
        active
          ? `Remove ${clubName} from favorite clubs`
          : `Add ${clubName} to favorite clubs`
      }
    >
      <Star
        className={cn(
          classes.icon,
          active ? "fill-wc-accent text-wc-accent" : "fill-none",
        )}
        strokeWidth={active ? 0 : 2}
      />
    </button>
  );
}
