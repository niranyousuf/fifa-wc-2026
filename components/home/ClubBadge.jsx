"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";

const BADGE_PALETTES = [
  "bg-rose-500/20 text-rose-300 border-rose-500/40",
  "bg-sky-500/20 text-sky-300 border-sky-500/40",
  "bg-emerald-500/20 text-emerald-300 border-emerald-500/40",
  "bg-amber-500/20 text-amber-300 border-amber-500/40",
  "bg-violet-500/20 text-violet-300 border-violet-500/40",
  "bg-indigo-500/20 text-indigo-300 border-indigo-500/40",
  "bg-cyan-500/20 text-cyan-300 border-cyan-500/40",
  "bg-orange-500/20 text-orange-300 border-orange-500/40",
];

function clubMonogram(name = "") {
  const words = name
    .replace(/\b(FC|CF|AC|SC|AS|SS|US|CD|UD|RC|SV|VfB|VfL|RB|1\.|BSC)\b/gi, "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length >= 2) {
    return `${words[0][0]}${words[1][0]}`.toUpperCase();
  }
  const clean = (words[0] || name || "?").replace(/[^a-zA-Z0-9]/g, "");
  return clean.slice(0, 3).toUpperCase() || "?";
}

function clubPalette(name = "") {
  let hash = 0;
  for (let i = 0; i < name.length; i += 1) {
    hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
  }
  return BADGE_PALETTES[hash % BADGE_PALETTES.length];
}

export function ClubBadge({ name, logo, size = "md", className }) {
  const [failed, setFailed] = useState(false);

  const sizeClasses =
    size === "lg"
      ? "h-12 w-12 text-sm sm:h-14 sm:w-14 sm:text-base"
      : size === "sm"
        ? "h-5 w-5 text-[9px]"
        : "h-6 w-6 text-[10px]";

  if (logo && !failed) {
    return (
      <img
        src={logo}
        alt={name || "Club"}
        onError={() => setFailed(true)}
        className={cn(sizeClasses, "shrink-0 object-contain", className)}
      />
    );
  }

  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full border font-bold tracking-tight",
        sizeClasses,
        clubPalette(name),
        className,
      )}
    >
      {clubMonogram(name)}
    </span>
  );
}
