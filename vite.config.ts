import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";

const themeFile = new URL("./theme.css", import.meta.url);

export default defineConfig({
  root: "preview",
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      "@luminyra/theme": themeFile.pathname,
    },
  },
});
