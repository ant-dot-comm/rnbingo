/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#121118",
        paper: "#fffaf0",
        jamz: "#f7941d",
        feelz: "#3ca342",
        dance: "#1673d2",
        sexy: "#e11931",
      },
      fontFamily: {
        display: ["Sedgwick Ave Display", "Impact", "Haettenschweiler", "Arial Narrow Bold", "sans-serif"],
        sans: ["Averia Sans Libre", "ui-sans-serif", "system-ui", "sans-serif"],
      },
      boxShadow: {
        card: "0 24px 80px rgba(15, 23, 42, 0.14)",
      },
    },
  },
  plugins: [],
};
