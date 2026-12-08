import { defineConfig } from "vite";

export default defineConfig({
  build: {
    rollupOptions: {
      external: ["electron"],
      // Main and preload both build into .vite/build; the plugin's default
      // "[name].js" names both index.js, so the preload overwrote (or was
      // overwritten by) main. Give it its own name; window.ts loads it.
      output: {
        entryFileNames: "preload.js",
      },
    },
  },
});
