import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        // Core brand
        brand: {
          white: "#FFFFFF",
          red: "#DF3036", // small accent details only
          "red-dark": "#B7242A",
          "red-soft": "#FDE8E8",
        },
        // Clinical / medical-marketing palette that pairs with the brand
        clinical: {
          100: "#E4EEF3",
          950: "#0B2436",
          900: "#0F3049",
          800: "#123C5C",
          700: "#155073", // primary deep clinical blue
          600: "#1C6688",
          500: "#2C82A3", // secondary blue
          400: "#4FA8BE",
        },
        vital: {
          600: "#1E8F7A", // health / vitals green-teal
          500: "#2CA893",
          400: "#5CC2AE",
          100: "#E3F6F2",
        },
        neutral: {
          950: "#0F172A",
          900: "#111827",
          700: "#374151",
          600: "#4B5563",
          500: "#6B7280",
          300: "#D1D5DB",
          200: "#E5E7EB",
          100: "#F3F4F6",
          50: "#F8FAFC",
        },
      },
      fontFamily: {
        display: ["var(--font-jakarta)", "system-ui", "sans-serif"],
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
      },
      boxShadow: {
        card: "0 1px 2px rgba(15, 23, 42, 0.04), 0 12px 32px -12px rgba(21, 80, 115, 0.18)",
      },
      borderRadius: {
        xl2: "1.25rem",
      },
      keyframes: {
        dash: {
          "0%": { strokeDashoffset: "1200" },
          "100%": { strokeDashoffset: "0" },
        },
      },
    },
  },
  plugins: [],
};
export default config;
