import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

// Existing backend/shared tests (app/tests/**) stay in node; component tests (src/**/*.test.tsx) use jsdom.
export default defineConfig({
  plugins: [react()],
  build: { outDir: "dist", sourcemap: false },
  test: {
    environment: "node",
    environmentMatchGlobs: [["src/**/*.test.tsx", "jsdom"]],
    include: ["tests/**/*.test.ts", "src/**/*.test.{ts,tsx}"],
  },
});
