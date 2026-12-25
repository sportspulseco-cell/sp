import { Inter, JetBrains_Mono } from "next/font/google";

/** The typefaces for every app. Change them here and all five follow. */
const sans = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-jetbrains-mono", display: "swap" });

/** Put on <html> in each app's root layout. */
export const fontVariables = `${sans.variable} ${mono.variable}`;
