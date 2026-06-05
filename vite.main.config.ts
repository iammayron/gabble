import { defineConfig } from "vite";

const isSigned = !!(process.env.APPLE_ID && process.env.APPLE_PASSWORD && process.env.APPLE_TEAM_ID);

export default defineConfig({
  define: {
    __IS_SIGNED__: JSON.stringify(isSigned),
  },
  build: {
    rollupOptions: {
      external: ["electron"],
    },
  },
  resolve: {
    conditions: ["node"],
    mainFields: ["module", "jsnext:main", "jsnext"],
  },
});
