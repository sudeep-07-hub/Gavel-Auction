/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,jsx,ts,tsx}",   // ← THIS LINE IS THE CRITICAL FIX
  ],
  theme: {
    extend: {
      colors: {
        "auction-bg":      "#0D0F14",
        "auction-surface": "#141720",
        "auction-card":    "#1A1D26",
        "auction-border":  "#2A2D35",
        "auction-gold":    "#C9A84C",
        "auction-gold-light": "#D4B86A",
        "auction-text":    "#E8E2D5",
        "auction-muted":   "#7A7871",
        "auction-red":     "#E05252",
        "auction-blue":    "#4A90D9",
      },
      fontFamily: {
        cormorant: ['"Cormorant Garamond"', "Georgia", "serif"],
        mono:      ['"DM Mono"', "Menlo", "monospace"],
        sans:      ['"Inter"', "system-ui", "sans-serif"],
      },
      fontSize: {
        "2xs": ["10px", { lineHeight: "14px" }],
      },
      animation: {
        "spin-slow":   "spin 2s linear infinite",
        "price-flash": "priceFlash 700ms ease-out forwards",
        "slide-in":    "slideIn 200ms ease-out forwards",
        "bid-pop":     "bidPop 300ms ease-out forwards",
        "pulse-gold":  "pulseGold 2s ease-in-out infinite",
        "shimmer":     "shimmer 1.8s ease-in-out infinite",
      },
      keyframes: {
        priceFlash: {
          "0%":   { color: "#FFFFFF" },
          "100%": { color: "#C9A84C" },
        },
        slideIn: {
          "0%":   { opacity: "0", transform: "translateX(120px)" },
          "100%": { opacity: "1", transform: "translateX(0)" },
        },
        bidPop: {
          "0%":   { opacity: "0", transform: "translateY(-12px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        pulseGold: {
          "0%, 100%": { opacity: "0.6" },
          "50%":       { opacity: "1" },
        },
        shimmer: {
          "0%":   { backgroundPosition: "-600px 0" },
          "100%": { backgroundPosition: "600px 0" },
        },
      },
      borderWidth: {
        "0.5": "0.5px",
      },
      spacing: {
        "18": "4.5rem",
        "88": "22rem",
      },
    },
  },
  plugins: [],
};
