import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";

import { lookFirst } from "./src/vite.js";

// The preview: every component of the package, in a console of made-up data.
export default defineConfig({
  root: "preview",
  base: "./",
  plugins: [react(), tailwindcss(), lookFirst()],
  resolve: {
    alias: [
      { find: "@luminyra/console/styles.css", replacement: new URL("./console.css", import.meta.url).pathname },
      { find: "@luminyra/console", replacement: new URL("./src", import.meta.url).pathname },
    ],
  },
  build: { outDir: "../dist", emptyOutDir: true },
});
