import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";

const file = (name: string) => new URL(name, import.meta.url).pathname;

export default defineConfig({
  root: "preview",
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      "@luminyra/theme/ticket.css": file("./ticket.css"),
      "@luminyra/theme": file("./theme.css"),
    },
  },
});
