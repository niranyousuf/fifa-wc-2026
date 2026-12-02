"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { NAV_LINKS } from "@/lib/navLinks";
import { cn } from "@/lib/utils";

function FootballLogoIcon() {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      aria-hidden="true"
      className="h-9 w-9 shrink-0 transition-transform duration-200 hover:scale-105"
    >
      <circle
        cx="20"
        cy="20"
        r="17"
        className="fill-wc-accent/15 stroke-wc-accent"
        strokeWidth="2"
      />
      <polygon
        points="20,11 28,17 25,26 15,26 12,17"
        className="fill-wc-accent"
      />
      <path
        d="M20 3v8M36 14l-8 3M30 34l-5-8M10 34l5-8M4 14l8 3"
        className="stroke-wc-accent"
        strokeWidth="1.9"
        strokeLinecap="round"
      />
    </svg>
  );
}

function NavLink({ href, label, onNavigate, mobile = false }) {
  const pathname = usePathname();
  const active = href === "/" ? pathname === "/" : pathname.startsWith(href);

  return (
    <Link
      href={href}
      onClick={onNavigate}
      className={cn(
        "group relative inline-flex w-fit items-center py-1 text-sm font-medium transition-colors",
        mobile ? "px-1 py-2" : "px-2.5",
        active
          ? "text-[hsl(var(--foreground))]"
          : "text-[hsl(var(--muted-foreground))] hover:text-[hsl(var(--foreground))]",
      )}
    >
      <span className="relative inline-block pb-[2px]">
        {label}
        <span
          aria-hidden="true"
          className={cn(
            "absolute bottom-0 left-0 h-[2px] w-full origin-left rounded-full bg-wc-accent transition-transform duration-200 ease-out",
            active ? "scale-x-100" : "scale-x-0 group-hover:scale-x-100",
          )}
        />
      </span>
    </Link>
  );
}

export function Navbar() {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!menuOpen) return undefined;

    const onKeyDown = (event) => {
      if (event.key === "Escape") setMenuOpen(false);
    };

    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [menuOpen]);

  const closeMenu = () => setMenuOpen(false);

  return (
    <header className="sticky top-0 z-40 border-b border-[hsl(var(--border))] bg-[hsl(var(--background))]/90 backdrop-blur">
      <div className="mx-auto max-w-content px-4 py-3 sm:py-4">
        <div className="flex items-center justify-between gap-3">
          <Link
            href="/"
            className="flex shrink-0 items-center"
            aria-label="Home"
            onClick={closeMenu}
          >
            <FootballLogoIcon />
          </Link>

          <nav
            className="hidden items-center gap-3 md:flex"
            aria-label="Main navigation"
          >
            {NAV_LINKS.map((link) => (
              <NavLink key={link.href} href={link.href} label={link.label} />
            ))}
          </nav>

          <button
            type="button"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-[hsl(var(--border))] bg-[hsl(var(--card))] md:hidden"
            aria-expanded={menuOpen}
            aria-controls="mobile-nav"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        <div
          id="mobile-nav"
          className={cn(
            "grid transition-[grid-template-rows] duration-200 md:hidden",
            menuOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]",
          )}
        >
          <div className="overflow-hidden">
            <nav
              className="flex flex-col gap-1 border-t border-[hsl(var(--border))] pt-3"
              aria-label="Mobile navigation"
            >
              {NAV_LINKS.map((link) => (
                <NavLink
                  key={link.href}
                  href={link.href}
                  label={link.label}
                  onNavigate={closeMenu}
                  mobile
                />
              ))}
            </nav>
          </div>
        </div>
      </div>
    </header>
  );
}
