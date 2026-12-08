import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "CampusPilot AI — Discover Opportunities. Verify Requirements. Shape Your Future.",
  description:
    "Student opportunity discovery, RuleTrap multi-format compliance checker, Pan-India hackathons, and personal deadline radar. 100% web-based with localStorage persistence.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <body className="min-h-screen bg-[#E6EAF5] text-[#1E243B] dark:bg-[#131624] dark:text-[#C0CAF5] transition-colors duration-150">
        {children}
      </body>
    </html>
  );
}
