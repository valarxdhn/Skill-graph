"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import useApp from "../../hooks/useApp.js";
import { SkillGraphLogo } from "../common/Icons.jsx";
import StatusMessage from "../common/StatusMessage.jsx";
import Sidebar from "./Sidebar.jsx";
import Topbar from "./Topbar.jsx";

function LandingHeader() {
  return (
    <header className="sticky top-0 z-30 border-b border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900">
            <SkillGraphLogo className="h-4 w-4" />
          </span>
          <span className="text-base font-semibold tracking-tight">SkillGraph</span>
        </Link>
        <nav aria-label="Landing navigation" className="flex items-center gap-2 sm:gap-3">
          <Link
            href="/explore"
            className="hidden rounded-lg px-3 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-900 sm:inline-flex"
          >
            Explore Concepts
          </Link>
          <Link
            href="/dashboard"
            className="rounded-lg px-3 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-900"
          >
            Dashboard
          </Link>
          <Link
            href="/learn"
            className="inline-flex min-h-9 items-center rounded-lg bg-zinc-900 px-3.5 py-2 text-sm font-medium text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
          >
            Start Learning
          </Link>
        </nav>
      </div>
    </header>
  );
}

export default function AppShell({ children }) {
  const pathname = usePathname();
  const { storageError } = useApp();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  if (pathname === "/") {
    return (
      <div className="flex min-h-screen flex-col">
        <LandingHeader />
        {storageError ? (
          <div className="mx-auto w-full max-w-6xl px-4 pt-4 sm:px-6">
            <StatusMessage variant="warning">
              {storageError.message} Existing saved data is not overwritten during initialization;
              changes may not persist until browser storage is available.
            </StatusMessage>
          </div>
        ) : null}
        {children}
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-zinc-50 dark:bg-zinc-950">
      <Sidebar
        collapsed={collapsed}
        onToggleCollapse={() => setCollapsed((prev) => !prev)}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar mobileOpen={mobileOpen} onOpenMobile={() => setMobileOpen(true)} />
        {storageError ? (
          <div className="mx-auto w-full max-w-6xl px-4 pt-4 sm:px-6">
            <StatusMessage variant="warning">
              {storageError.message} Existing saved data is not overwritten during initialization;
              changes may not persist until browser storage is available.
            </StatusMessage>
          </div>
        ) : null}
        <div className="flex flex-1 flex-col">{children}</div>
      </div>
    </div>
  );
}
