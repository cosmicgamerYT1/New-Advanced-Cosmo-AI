/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        cosmo: {
          bg: "#080A14",
          sidebar: "#0B0E1C",
          border: "#1E2540",
          accent: "#4F8EF7",
          accentDark: "#3A73D9",
          glow: "#8B7CF6",
          text: "#E8EBF5",
          subtext: "#8992AD",
          bubble: "#111528",
          userBubble: "#182248",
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
        twinkle: {
          "0%, 100%": { opacity: "0.35" },
          "50%": { opacity: "1" },
        },
        drift: {
          "0%": { transform: "translate(0, 0) scale(1)" },
          "50%": { transform: "translate(-2%, 3%) scale(1.05)" },
          "100%": { transform: "translate(0, 0) scale(1)" },
        },
      },
      animation: {
        fadeIn: "fadeIn 0.25s ease-out",
        pulseDot: "pulseDot 1.4s ease-in-out infinite",
        twinkle: "twinkle 4s ease-in-out infinite",
        drift: "drift 22s ease-in-out infinite",
      },
    },
  },
  darkMode: "class",
  plugins: [],
};
