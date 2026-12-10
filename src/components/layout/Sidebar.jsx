"use client";

import StudentAvatar from "../common/StudentAvatar.jsx";
import useApp from "../../hooks/useApp.js";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef } from "react";
import {
  BarChartIcon,
  BookOpenIcon,
  BriefcaseIcon,
  ChevronLeftIcon,
  CompassIcon,
  DashboardIcon,
  LayersIcon,
  MapIcon,
  SkillGraphLogo,
  TargetIcon,
  UserIcon,
  XIcon,
} from "../common/Icons.jsx";

export const SIDEBAR_SECTIONS = [
  { label: "Study workspace", items: [
    { href: "/home", label: "Home", icon: DashboardIcon },
    { href: "/learn", label: "AI Tutor", icon: BookOpenIcon },
    { href: "/learn/curriculum", label: "Curriculum", icon: CompassIcon },
    { href: "/explore", label: "Explore topics", icon: CompassIcon },
  ] },
  { label: "Progress & assessment", items: [
    { href: "/skills", label: "My Skills", icon: LayersIcon },
    { href: "/roadmap", label: "Learning Roadmap", icon: MapIcon },
    { href: "/explore?assess=1", label: "Assessments", icon: BookOpenIcon },
    { href: "/dashboard", label: "Dashboard", icon: DashboardIcon },
    { href: "/analytics", label: "Analytics", icon: BarChartIcon },
  ] },
  { label: "Career", items: [
    { href: "/analysis", label: "Skill analysis", icon: TargetIcon },
    { href: "/careers", label: "Career goals", icon: BriefcaseIcon },
  ] },
  { label: "Personal", items: [
    { href: "/profile", label: "Profile", icon: UserIcon },
  ] },
];

function SidebarNavContent({ collapsed, onNavigate }) {
  const { profile } = useApp();
  const pathname = usePathname();
  const params = useSearchParams();
  const destination = pathname === "/explore" && params.get("assess") === "1" ? "/explore?assess=1" : pathname;

  return (
    <nav aria-label="Application navigation" className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
      {SIDEBAR_SECTIONS.map((section) => (
        <div key={section.label} className="space-y-1">
          {!collapsed ? (
            <p className="px-2.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              {section.label}
            </p>
          ) : null}
          <ul className="space-y-0.5">
            {section.items.map((item) => {
              const Icon = item.icon;
              const active =
                destination === item.href ||

                (item.href === "/explore?assess=1" && pathname.startsWith("/assessment/"));
              return (
                <li key={item.href}>
                  <Link
                    prefetch={false}
                    href={item.href}
                    onClick={onNavigate}
                    aria-label={item.label}
                    aria-current={active ? "page" : undefined}
                    title={collapsed ? item.label : undefined}
                    className={`flex min-h-10 items-center gap-3 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors ${
                      active
                        ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900"
                        : "text-zinc-700 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-900"
                    }`}
                  >
                    {item.href === "/profile" ? <StudentAvatar id={profile.avatarId} size={24}/> : <Icon className="h-4 w-4" />}
                    {!collapsed ? <span className="sidebar-label truncate">{item.label}</span> : null}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

export default function Sidebar({ collapsed, onToggleCollapse, mobileOpen, onCloseMobile }) {
  const drawerRef = useRef(null);

  useEffect(() => {
    if (!mobileOpen) return;

    const drawer = drawerRef.current;
    const desktop = window.matchMedia("(min-width: 64rem)");
    if (desktop.matches) return;

    drawer.showModal();
    function closeOnDesktop(event) {
      if (event.matches) drawer.close();
    }
    desktop.addEventListener("change", closeOnDesktop);
    return () => {
      desktop.removeEventListener("change", closeOnDesktop);
      if (drawer.open) drawer.close();
    };
  }, [mobileOpen]);

  return (
    <>
      <aside
        className={`sticky top-0 hidden h-dvh shrink-0 flex-col border-r border-zinc-200 bg-white  dark:border-zinc-800 dark:bg-zinc-950 lg:flex ${
          collapsed ? "w-20" : "w-64"
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-zinc-200 px-3 dark:border-zinc-800">
          <Link href="/home" aria-label="SkillGraph home" className="flex items-center gap-2.5 overflow-hidden px-1">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900">
              <SkillGraphLogo className="h-4 w-4" />
            </span>
            {!collapsed ? (
              <div className="min-w-0">
                <span className="block truncate text-sm font-semibold tracking-tight">SkillGraph</span>
                <span className="block truncate text-[11px] text-zinc-500 dark:text-zinc-400">
                  Adaptive CSE Teacher
                </span>
              </div>
            ) : null}
          </Link>
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="rounded-md p-1.5 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-900 dark:hover:text-zinc-100"
          >
            <ChevronLeftIcon className={`h-4 w-4 transition-transform ${collapsed ? "rotate-180" : ""}`} />
          </button>
        </div>
        <Suspense><SidebarNavContent collapsed={collapsed} /></Suspense>
      </aside>

        <dialog
          ref={drawerRef}
          id="mobile-navigation"
          aria-label="Mobile navigation"
          onClose={(event) => {
            if (!event.currentTarget.open) onCloseMobile();
          }}
          onClick={(event) => {
            if (event.target === event.currentTarget) event.currentTarget.close();
          }}
          className="fixed inset-0 m-0 h-dvh max-h-none w-72 max-w-[85vw] bg-white p-0 text-zinc-900 backdrop:bg-zinc-950/40 dark:bg-zinc-950 dark:text-zinc-100"
        >
          <div className="flex h-full flex-col border-r border-zinc-200 dark:border-zinc-800">
            <div className="flex h-16 items-center justify-between border-b border-zinc-200 px-4 dark:border-zinc-800">
              <Link href="/home" onNavigate={() => drawerRef.current.close()} className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900">
                  <SkillGraphLogo className="h-4 w-4" />
                </span>
                <div>
                  <span className="block text-sm font-semibold">SkillGraph</span>
                  <span className="block text-[11px] text-zinc-500 dark:text-zinc-400">Adaptive CSE Teacher</span>
                </div>
              </Link>
              <button
                type="button"
                onClick={() => drawerRef.current.close()}
                aria-label="Close navigation menu"
                autoFocus
                className="rounded-md p-1.5 text-zinc-500 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-900"
              >
                <XIcon className="h-5 w-5" />
              </button>
            </div>
            <Suspense><SidebarNavContent collapsed={false} onNavigate={() => drawerRef.current.close()} /></Suspense>
          </div>
        </dialog>
    </>
  );
}
