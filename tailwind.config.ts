import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#eef6ff",
          100: "#d9ecff",
          500: "#2b74ff",
          600: "#1f5fe0",
          700: "#194dbd",
          900: "#0b2a6b",
        },
      },
    },
  },
  plugins: [],
};
export default config;
