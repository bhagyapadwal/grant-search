import { defineConfig } from "astro/config";

export default defineConfig({
  // The Content-Security-Policy in public/_headers blocks styles written inside pages.
  build: { inlineStylesheets: "never" },
});
