"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import useApp from "../../hooks/useApp.js";

import StatusMessage from "../common/StatusMessage.jsx";
import AmbientBackground from "./AmbientBackground.jsx";
import Sidebar from "./Sidebar.jsx";
import Topbar from "./Topbar.jsx";

export default function AppShell({ children }) {
  const pathname = usePathname();
  const { storageError } = useApp();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    try { if (localStorage.getItem("skillgraph-sidebar") === "collapsed") { const frame = requestAnimationFrame(() => setCollapsed(true)); return () => cancelAnimationFrame(frame); } } catch {}
  }, []);

  function toggleSidebar() {
    setCollapsed(!collapsed);
    try { localStorage.setItem("skillgraph-sidebar", collapsed ? "expanded" : "collapsed"); } catch {}
  }
  if (pathname === "/" || pathname === "/welcome") return <><AmbientBackground pathname={pathname}/><a className="skip-link" href="#page-content">Skip to content</a>{children}</>;
  return (
    <>
    <AmbientBackground pathname={pathname}/>
    <a className="skip-link" href="#page-content">Skip to content</a>
    <div className="app-frame flex min-h-screen bg-zinc-50 dark:bg-zinc-950">
      <Sidebar
        collapsed={collapsed}
        onToggleCollapse={toggleSidebar}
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
        <div id="page-content" tabIndex={-1} key={pathname} className="page-entry flex flex-1 flex-col">{children}</div>
      </div>
    </div>
    </>
  );
}
