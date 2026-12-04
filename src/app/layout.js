import "./globals.css";

export const metadata = {
  title: "SkillGraph",
  description: "Diagnose, teach, practice, and re-measure your technical skills.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
