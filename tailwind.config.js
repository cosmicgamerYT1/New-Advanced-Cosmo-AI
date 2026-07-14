/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        cosmo: {
          bg: "#FAF9F6",
          sidebar: "#F4F1EA",
          border: "#E8E4DA",
          accent: "#D97757",
          accentDark: "#C15F3C",
          text: "#2D2A26",
          subtext: "#6B675F",
          bubble: "#FFFFFF",
          userBubble: "#EDE9DF",
        },
        cosmodark: {
          bg: "#1A1915",
          sidebar: "#141310",
          border: "#2A2823",
          text: "#F0EDE6",
          subtext: "#A8A399",
          bubble: "#232019",
        },
      },
      fontFamily: {
        sans: ["Inter", "ui-sans-serif", "system-ui", "sans-serif"],
        serif: ["Georgia", "ui-serif", "serif"],
      },
      keyframes: {
        fadeIn: {
          "0%": { opacity: "0", transform: "translateY(4px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        pulseDot: {
          "0%, 80%, 100%": { transform: "scale(0.6)", opacity: "0.4" },
          "40%": { transform: "scale(1)", opacity: "1" },
        },
      },
      animation: {
        fadeIn: "fadeIn 0.25s ease-out",
        pulseDot: "pulseDot 1.4s ease-in-out infinite",
      },
    },
  },
  darkMode: "class",
  plugins: [],
};
