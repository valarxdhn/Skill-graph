"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import useApp from "../../hooks/useApp.js";
import { MenuIcon, UserIcon } from "../common/Icons.jsx";
import SearchInput from "../common/SearchInput.jsx";

const ROUTE_TITLES = {
  "/dashboard": "Dashboard",
  "/learn": "AI Tutor & Learning Workspace",
  "/explore": "Explore Concepts",
  "/skills": "My Skills",
  "/analysis": "Skill Gap Analysis",
  "/roadmap": "Learning Roadmap",
  "/careers": "Career Explorer",
  "/analytics": "Progress & Analytics",
  "/profile": "Profile & Settings",
};

export default function Topbar({ onOpenMobile }) {
  const pathname = usePathname();
  const router = useRouter();
  const { profile } = useApp();
  const [search, setSearch] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);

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
    router.push(q ? `/explore?q=${encodeURIComponent(q)}` : "/explore");
  }

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-zinc-200 bg-white px-4 dark:border-zinc-800 dark:bg-zinc-950 sm:px-6">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobile}
          aria-label="Open navigation menu"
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
          placeholder="Search concepts or skills..."
          ariaLabel="Search concepts or skills"
        />
      </form>

      <div className="relative">
        <button
          type="button"
          onClick={() => setMenuOpen((prev) => !prev)}
          aria-expanded={menuOpen}
          aria-haspopup="menu"
          className="flex items-center gap-2 rounded-lg border border-zinc-200 px-2.5 py-1.5 text-sm hover:bg-zinc-100 dark:border-zinc-800 dark:hover:bg-zinc-900"
        >
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-zinc-900 text-xs font-semibold text-white dark:bg-zinc-100 dark:text-zinc-900">
            {initials || <UserIcon className="h-3.5 w-3.5" />}
          </span>
          <span className="hidden max-w-28 truncate font-medium sm:inline">
            {profile.name || "Learner"}
          </span>
        </button>

        {menuOpen ? (
          <div
            role="menu"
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
              role="menuitem"
              onClick={() => setMenuOpen(false)}
              className="mt-1 block rounded-lg px-3 py-2 text-sm hover:bg-zinc-100 dark:hover:bg-zinc-900"
            >
              Profile & Settings
            </Link>
            <Link
              href="/analytics"
              role="menuitem"
              onClick={() => setMenuOpen(false)}
              className="block rounded-lg px-3 py-2 text-sm hover:bg-zinc-100 dark:hover:bg-zinc-900"
            >
              Progress & Analytics
            </Link>
          </div>
        ) : null}
      </div>
    </header>
  );
}
