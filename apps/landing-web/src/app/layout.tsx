import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { fontVariables } from "@sportspulse/ui/fonts";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getMessages } from "next-intl/server";
import { Heartbeat, RouteProgress } from "@sportspulse/ui";
import "@sportspulse/ui/tokens.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "SportsPulse — The pulse of every league.",
  description:
    "The unified league management engine. Autonomous logistics, automated substitutions, real-time revenue, and predictive intelligence for elite sports.",
  metadataBase: new URL("https://sportspulse.us"),
  openGraph: {
    title: "SportsPulse — The pulse of every league.",
    description:
      "The unified league management engine. Autonomous logistics, automated substitutions, real-time revenue, and predictive intelligence.",
    type: "website"
  }
};

export const viewport: Viewport = {
  themeColor: "#050505"
};

export default async function RootLayout({
  children
}: {
  children: React.ReactNode;
}) {
  const locale = await getLocale();
  const messages = await getMessages();
  return (
    <html
      lang={locale}
      className={`${fontVariables} dark`}
    >
      <body className="bg-bg text-fg antialiased">
        <Suspense fallback={null}>
          <RouteProgress />
        </Suspense>
        <NextIntlClientProvider locale={locale} messages={messages}>
          {children}
        </NextIntlClientProvider>
        <Heartbeat />
      </body>
    </html>
  );
}
