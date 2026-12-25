import type { Config } from "tailwindcss";
import preset from "@sportspulse/ui/tailwind-preset";

const config: Config = {
  presets: [preset],
  content: [
    "./src/**/*.{ts,tsx}",
    "../../packages/ui/src/**/*.{ts,tsx}",
    "../../packages/registration-funnel/src/**/*.{ts,tsx}"
  ],
  // Marketing-only additions. Shared values come from the preset.
  theme: {
    extend: {
      colors: {
        cyan: { DEFAULT: "var(--cyan)", glow: "var(--cyan-glow)" },
        navy: { DEFAULT: "var(--navy)", deep: "var(--navy-deep)" },
        electric: { DEFAULT: "var(--electric)", glow: "var(--electric-glow)" }
      },
      borderRadius: { xl: "16px", "2xl": "20px" },
      letterSpacing: { widest: "0.18em" },
      transitionTimingFunction: { spring: "cubic-bezier(0.34, 1.56, 0.64, 1)" },
      maxWidth: { container: "1240px" }
    }
  }
};

export default config;
