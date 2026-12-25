import type { Metadata } from "next";
import { Suspense } from "react";
import { fontVariables } from "@sportspulse/ui/fonts";
import { RouteProgress, ThemeProvider } from "@sportspulse/ui";
import "@sportspulse/ui/theme.css";
import "@sportspulse/ui/guided.css";

export const metadata: Metadata = {
  title: "SportsPulse · Org Admin",
  description: "Manage your organization's leagues, seasons, and divisions."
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
        <ThemeProvider storageKey="sp-org-admin-theme">
          <Suspense fallback={null}>
            <RouteProgress />
          </Suspense>
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
