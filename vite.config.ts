import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Publicado em https://rian-mestre.github.io/som-by-rian/
export default defineConfig({
  base: "/som-by-rian/",
  plugins: [react()],
});
