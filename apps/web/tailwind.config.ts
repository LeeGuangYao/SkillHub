import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./features/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}"
  ],
  theme: {
    extend: {
      colors: {
        canvas: "#FAFAF8",
        ink: "#171717",
        muted: "#667085",
        line: "#E5E7EB",
        primary: "#2563EB"
      }
    }
  },
  plugins: []
};

export default config;
