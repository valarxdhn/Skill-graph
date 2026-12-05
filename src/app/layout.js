import "./globals.css";
import { Suspense } from "react";
import { AppProvider } from "../context/AppContext.jsx";
import AppNavigation from "../components/layout/AppNavigation.jsx";

export const metadata = {
  title: "SkillGraph",
  description: "Learn programming with source-attributed, adaptive AI teaching.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col">
        <AppProvider>
          <Suspense fallback={<header className="border-b border-zinc-200 bg-white px-4 py-4">SkillGraph</header>}>
            <AppNavigation />
          </Suspense>
          {children}
        </AppProvider>
      </body>
    </html>
  );
}
