/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"IBM Plex Sans Arabic"', '"Tajawal"', "system-ui", "sans-serif"],
        display: ['"Tajawal"', '"IBM Plex Sans Arabic"', "sans-serif"],
      },
      colors: {
        // لوحة ألوان داكنة احترافية
        ink: {
          950: "#04120f",
          900: "#071a16",
          850: "#0a231e",
          800: "#0e2c26",
          750: "#123630",
          700: "#17423b",
          600: "#1f544b",
          500: "#2b6b60",
        },
        // أزرق رئيسي
        brand: {
          50: "#effcf9",
          100: "#d7f7f0",
          200: "#b0efe4",
          300: "#7ee2d3",
          400: "#3fcdbc",
          500: "#14b8a6",
          600: "#0d9488",
          700: "#0f766e",
        },
        sky: {
          400: "#2dd4bf",
          500: "#14b8a6",
        },
        // لون ثانوي بنفسجي مائل للأزرق (غير بنفسجي صريح)
        iris: {
          400: "#fbbf24",
          500: "#f59e0b",
        },
        // ألوان حالة
        success: "#34d399",
        warning: "#fbbf24",
        danger: "#f87171",
      },
      backgroundImage: {
        "radial-fade": "radial-gradient(ellipse at top, rgba(20,184,166,0.10), transparent 60%)",
      },
      boxShadow: {
        glow: "0 0 40px -10px rgba(20, 184, 166, 0.28)",
        card: "0 1px 0 0 rgba(255,255,255,0.04) inset, 0 20px 40px -24px rgba(0,0,0,0.6)",
      },
    },
  },
  plugins: [],
};
