/** Tailwind configuration: our "cybersecurity" colour palette lives here. */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        ink: {
          950: "#03060d", // page background (near black navy)
          900: "#070d1a", // cards
          800: "#0d1628", // raised elements / inputs
          700: "#16223a", // borders
          600: "#24344f",
        },
        neon: {
          green: "#3dff9a",
          cyan: "#22d3ee",
        },
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "sans-serif"],
        mono: ["JetBrains Mono", "ui-monospace", "monospace"],
      },
      boxShadow: {
        glow: "0 0 24px -6px rgba(34, 211, 238, 0.45)",
        "glow-green": "0 0 24px -6px rgba(61, 255, 154, 0.45)",
      },
    },
  },
  plugins: [],
};
