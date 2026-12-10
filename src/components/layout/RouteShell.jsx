"use client";

import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import AmbientBackground from "./AmbientBackground.jsx";

const StudentShell = dynamic(() => import("./AppShell.jsx"));

export default function RouteShell({ children }) {
  const pathname = usePathname();
  if (pathname === "/" || pathname === "/welcome") {
    return <>
      <AmbientBackground pathname={pathname}/>
      <a className="skip-link" href="#page-content">Skip to content</a>
      {children}
    </>;
  }
  return <StudentShell>{children}</StudentShell>;
}
