"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import useApp from "../../hooks/useApp.js";
import StatusMessage from "../common/StatusMessage.jsx";

const navigationItems = [
  { href: "/", label: "Home" },
  { href: "/profile", label: "Profile" },
  { href: "/skills", label: "My Skills" },
  { href: "/careers", label: "Careers" },
  { href: "/analysis", label: "Skill Gap" },
  { href: "/learn", label: "Learn" },
  { href: "/roadmap", label: "Roadmap" },
  { href: "/dashboard", label: "Dashboard" },
];

export default function AppNavigation() {
  const pathname = usePathname();
  const { storageError } = useApp();

  return (
    <>
      <header className="border-b border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-3 px-4 py-4 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:gap-3">
            <Link className="text-lg font-semibold tracking-tight" href="/">
              SkillGraph
            </Link>
            <span className="text-sm text-zinc-600 dark:text-zinc-400">
              Local-first technical skill development
            </span>
          </div>
          <nav aria-label="Primary">
            <ul className="flex flex-wrap gap-1">
              {navigationItems.map((item) => {
                const active = pathname === item.href;
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      className={`inline-flex min-h-10 items-center rounded-md px-3 text-sm font-medium transition-colors ${
                        active
                          ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900"
                          : "text-zinc-700 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-900"
                      }`}
                    >
                      {item.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
        </div>
      </header>
      {storageError ? (
        <div className="mx-auto w-full max-w-6xl px-4 pt-4 sm:px-6">
          <StatusMessage variant="warning">
            {storageError.message} Existing saved data is not overwritten during initialization;
            changes may not persist until browser storage is available.
          </StatusMessage>
        </div>
      ) : null}
    </>
  );
}
