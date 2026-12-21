import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

export default defineConfig({
  // Relative asset paths, so the build works under /mask-map/ on GitHub Pages
  base: "./",
  plugins: [react()],
  server: { port: 3000 },
  build: { outDir: "build" },
  test: {
    environment: "jsdom",
    setupFiles: "./src/setupTests.js",
  },
});
