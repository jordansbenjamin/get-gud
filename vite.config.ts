/// <reference types="vitest/config" />
import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

// Local-only study app. No deploy target, so defaults are fine.
export default defineConfig({
  plugins: [react()],
  test: {
    globals: true,
    environment: "node",
  },
});
