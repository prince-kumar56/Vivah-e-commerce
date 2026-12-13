import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/features/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        ivory: {
          DEFAULT: "#FBF8F3",
          warm: "#F5EFE6",
        },
        champagne: {
          DEFAULT: "#EADBC8",
          light: "#F3E9DC",
        },
        maroon: {
          DEFAULT: "#5C1622",
          deep: "#3E0E17",
        },
        wine: {
          DEFAULT: "#7A1F2E",
        },
        gold: {
          DEFAULT: "#B89550",
          muted: "#C9A96E",
          dark: "#8F6F32",
        },
        ink: {
          DEFAULT: "#1E1917",
          muted: "#5A504B",
        },
      },
      fontFamily: {
        serif: ["var(--font-cormorant)", "Georgia", "serif"],
        sans: ["var(--font-plus-jakarta)", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};

export default config;
