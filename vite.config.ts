import { defineConfig } from 'vite';

export default defineConfig({
  // Relative paths, so the built game runs from any folder (and from a published page's own files).
  base: './',
  server: {
    // Demo-recording scripts write .webm files into recordings/ while the
    // dev server they're driving is running; Vite's watcher picking up a
    // file mid-write has crashed the server with EBUSY on Windows. So have the built copies put up for publishing
    // (dist-pages/ is rewritten whole by scripts/deploy-pages.mjs) -- nothing the dev server serves.
    watch: {
      ignored: ['**/recordings/**', '**/dist/**', '**/dist-*/**'],
    },
  },
});
