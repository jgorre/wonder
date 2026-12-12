import { defineConfig } from 'vite';

// Static site, no backend. `base: './'` keeps the build portable to any static host or subpath.
export default defineConfig({
  base: './',
  server: { port: 5173, strictPort: false },
  preview: { port: 4173 },
});
