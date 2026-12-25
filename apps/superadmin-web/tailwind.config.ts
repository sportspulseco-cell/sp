import type { Config } from "tailwindcss";
import preset from "@sportspulse/ui/tailwind-preset";

const config: Config = {
  presets: [preset],
  content: [
    "./src/**/*.{ts,tsx}",
    "../../packages/ui/src/**/*.{ts,tsx}",
    "../../packages/registration-funnel/src/**/*.{ts,tsx}",
    // Shared admin screens (review queue, regions, venues...) render here too.
    "../../packages/admin-pages/src/**/*.{ts,tsx}"
  ]
};

export default config;
