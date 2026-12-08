/**
 * Tailwind configuration - a "deep blue night" pixel-art theme.
 * Blue is the mood; green / amber / red are used only when they MEAN something
 * (strong / medium / weak).
 */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    // Pixel art has no round corners: every "rounded-*" class becomes square
    borderRadius: { none: "0", DEFAULT: "0", sm: "0", md: "0", lg: "0", xl: "0", full: "0" },
    extend: {
      colors: {
        bg: "#050a1c",      // deep night-blue page background
        surface: "#0b1534", // raised panels
        line: "#1d3170",    // borders, empty bar blocks
        fg: "#e8f0ff",      // main text (blue-white)
        muted: "#adc2ee",   // secondary text (brighter = easier to read)
        faint: "#7690cc",   // hints, placeholders
        accent: "#4da3ff",  // glowing blue highlight
        glow: "#a8d8ff",    // brightest blue
        good: "#6fe3a1",    // strong / safe
        warn: "#ffd166",    // medium
        bad: "#ff6b6b",     // weak / breached
      },
      fontFamily: {
        // Pixel fonts where text is big or short; a clean mono font where you read
        serif: ['"Pixelify Sans"', "monospace"],            // headings (large, pixel)
        sans: ['"JetBrains Mono"', "ui-monospace", "monospace"], // reading text (terminal feel, very legible)
        mono: ['"JetBrains Mono"', "ui-monospace", "monospace"], // passwords and hashes
        pixel: ["Silkscreen", "monospace"],                  // short HUD labels, buttons
      },
    },
  },
  plugins: [],
};
