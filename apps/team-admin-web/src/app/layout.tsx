import type { Metadata } from "next";
import { Suspense } from "react";
import { fontVariables } from "@sportspulse/ui/fonts";
import { Heartbeat, RouteProgress, ThemeProvider } from "@sportspulse/ui";
import "@sportspulse/ui/theme.css";
import "@sportspulse/ui/guided.css";

export const metadata: Metadata = {
  title: "SportsPulse · Team Admin",
  description: "Manage your roster, lineups, and team home."
};

export default function RootLayout({
  children
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={fontVariables}
    >
      <body className="min-h-screen bg-bg font-sans text-fg antialiased">
        <ThemeProvider storageKey="sp-team-admin-theme">
          <Suspense fallback={null}>
            <RouteProgress />
          </Suspense>
          {children}
          <Heartbeat />
        </ThemeProvider>
      </body>
    </html>
  );
}
