"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import {
  loadFavoriteTeamIds,
  toggleFavoriteTeamId,
} from "@/lib/favoriteTeams";

const CLUB_STORAGE_KEY = "ff_favorite_clubs";

function loadFavoriteClubIds() {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(CLUB_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((id) => typeof id === "string" && id.trim())
      : [];
  } catch {
    return [];
  }
}

function saveFavoriteClubIds(ids) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(CLUB_STORAGE_KEY, JSON.stringify(ids));
  } catch {
    // Ignore storage quota errors.
  }
}

const FavoriteTeamsContext = createContext(null);

export function FavoriteTeamsProvider({ children }) {
  const [favoriteIds, setFavoriteIds] = useState([]);
  const [favoriteClubIds, setFavoriteClubIds] = useState([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setFavoriteIds(loadFavoriteTeamIds());
    setFavoriteClubIds(loadFavoriteClubIds());
    setHydrated(true);
  }, []);

  const isFavorite = useCallback(
    (teamId) => favoriteIds.includes(teamId),
    [favoriteIds],
  );

  const toggleFavorite = useCallback((teamId) => {
    setFavoriteIds((current) => toggleFavoriteTeamId(teamId, current));
  }, []);

  const isFavoriteClub = useCallback(
    (clubSlug) => favoriteClubIds.includes(clubSlug),
    [favoriteClubIds],
  );

  const toggleFavoriteClub = useCallback((clubSlug) => {
    setFavoriteClubIds((current) => {
      const exists = current.includes(clubSlug);
      const next = exists
        ? current.filter((id) => id !== clubSlug)
        : [...current, clubSlug];
      saveFavoriteClubIds(next);
      return next;
    });
  }, []);

  const value = useMemo(
    () => ({
      favoriteIds,
      favoriteClubIds,
      hydrated,
      isFavorite,
      toggleFavorite,
      isFavoriteClub,
      toggleFavoriteClub,
    }),
    [
      favoriteIds,
      favoriteClubIds,
      hydrated,
      isFavorite,
      toggleFavorite,
      isFavoriteClub,
      toggleFavoriteClub,
    ],
  );

  return (
    <FavoriteTeamsContext.Provider value={value}>
      {children}
    </FavoriteTeamsContext.Provider>
  );
}

export function useFavoriteTeams() {
  const context = useContext(FavoriteTeamsContext);

  if (!context) {
    throw new Error("useFavoriteTeams must be used within FavoriteTeamsProvider");
  }

  return context;
}
