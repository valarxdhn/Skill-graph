"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useRef, useState } from "react";
import useApp from "../../hooks/useApp.js";
import { MenuIcon, SearchIcon, UserIcon, XIcon } from "../common/Icons.jsx";
import SearchInput from "../common/SearchInput.jsx";

const ROUTE_TITLES = {
  "/": "Home",
  "/dashboard": "Dashboard",
  "/learn": "AI Tutor",
  "/learn/curriculum": "My Subjects",
  "/explore": "Explore topics",
  "/skills": "My Skills",
  "/analysis": "Skill progress",
  "/roadmap": "Learning Roadmap",
  "/careers": "Career Explorer",
  "/analytics": "Activity history",
  "/search": "Search",
  "/profile": "Profile & Settings",
};

export default function Topbar({ mobileOpen, onOpenMobile }) {
  const pathname = usePathname();
  const router = useRouter();
  const { profile } = useApp();
  const [search, setSearch] = useState("");
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const profileButtonRef = useRef(null);

  const pageTitle = pathname.startsWith("/assessment/")
    ? "Skill Assessment"
    : ROUTE_TITLES[pathname] || "SkillGraph";

  const initials = profile.name
    ? profile.name
        .split(/\s+/)
        .slice(0, 2)
        .map((part) => part[0]?.toUpperCase() || "")
        .join("")
    : "";

  function handleSearchSubmit(event) {
    event.preventDefault();
    const q = search.trim();
    setMobileSearchOpen(false);
    router.push(`/search?q=${encodeURIComponent(q)}`);
  }

  return (
    <header className="app-topbar sticky top-0 z-30 flex min-h-16 flex-wrap items-center justify-between gap-4 border-b border-zinc-200 bg-white px-4 dark:border-zinc-800 dark:bg-zinc-950 sm:px-6">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobile}
          aria-label="Open navigation menu"
          aria-haspopup="dialog"
          aria-expanded={mobileOpen}
          aria-controls="mobile-navigation"
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-200 text-zinc-700 hover:bg-zinc-100 dark:border-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-900 lg:hidden"
        >
          <MenuIcon className="h-4 w-4" />
        </button>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold">{pageTitle}</p>
        </div>
      </div>

      <form onSubmit={handleSearchSubmit} className="hidden max-w-xs flex-1 sm:block">
        <SearchInput
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search subjects, skills or sessions..."
          ariaLabel="Search subjects, skills or sessions"
        />
      </form>

      <button
        type="button"
        onClick={() => setMobileSearchOpen((open) => !open)}
        aria-label={mobileSearchOpen ? "Close concept search" : "Open concept search"}
        aria-expanded={mobileSearchOpen}
        aria-controls="mobile-concept-search"
        className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-200 text-zinc-700 hover:bg-zinc-100 dark:border-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-900 sm:hidden"
      >
        {mobileSearchOpen ? <XIcon className="h-4 w-4" /> : <SearchIcon className="h-4 w-4" />}
      </button>

      {mobileSearchOpen ? (
        <form
          id="mobile-concept-search"
          onSubmit={handleSearchSubmit}
          className="order-last w-full pb-3 sm:hidden"
        >
          <SearchInput
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search subjects, skills or sessions..."
            ariaLabel="Search subjects, skills or sessions"
            autoFocus
          />
        </form>
      ) : null}

      <div
        className="relative"
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) setMenuOpen(false);
        }}
        onKeyDown={(event) => {
          if (menuOpen && event.key === "Escape") {
            event.preventDefault();
            setMenuOpen(false);
            profileButtonRef.current.focus();
          }
        }}
      >
        <button
          ref={profileButtonRef}
          type="button"
          onClick={() => setMenuOpen((prev) => !prev)}
          aria-label={profile.name ? `Profile options for ${profile.name}` : "Profile options"}
          aria-expanded={menuOpen}
          aria-controls="profile-options"
          className="flex items-center gap-2 rounded-lg border border-zinc-200 px-2.5 py-1.5 text-sm hover:bg-zinc-100 dark:border-zinc-800 dark:hover:bg-zinc-900"
        >
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-zinc-900 text-xs font-semibold text-white dark:bg-zinc-100 dark:text-zinc-900">
            {initials || <UserIcon className="h-3.5 w-3.5" />}
          </span>
          <span className="hidden max-w-28 truncate font-medium sm:inline">
            {profile.name || "Learner"}
          </span>
        </button>

          <nav
            id="profile-options"
            aria-label="Profile options"
            hidden={!menuOpen}
            className="absolute right-0 mt-2 w-52 rounded-xl border border-zinc-200 bg-white p-1.5 shadow-sm dark:border-zinc-800 dark:bg-zinc-950"
          >
            <div className="border-b border-zinc-200 px-3 py-2 text-xs dark:border-zinc-800">
              <p className="font-semibold truncate">{profile.name || "Local Learner"}</p>
              <p className="truncate text-zinc-500 dark:text-zinc-400">
                {profile.targetCareerId ? `Target: ${profile.targetCareerId}` : "No target career set"}
              </p>
            </div>
            <Link
              href="/profile"
              onNavigate={() => setMenuOpen(false)}
              className="mt-1 block rounded-lg px-3 py-2 text-sm hover:bg-zinc-100 dark:hover:bg-zinc-900"
            >
              Profile & Settings
            </Link>
            <Link
              href="/analytics"
              onNavigate={() => setMenuOpen(false)}
              className="block rounded-lg px-3 py-2 text-sm hover:bg-zinc-100 dark:hover:bg-zinc-900"
            >
              Progress & Analytics
            </Link>
          </nav>
      </div>
    </header>
  );
}
