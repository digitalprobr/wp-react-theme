import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import path from 'path';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  root: '.',
  base: './',          // relative paths so WP can serve from any install dir
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
    manifest: true,    // functions.php reads .vite/manifest.json to bust cache
    rollupOptions: {
      input: 'src/main.jsx',
      output: {
        // Split vendor libs (React, React-DOM) into a separate chunk.
        // They rarely change, so browsers cache them long-term while
        // app code gets new hashes on each deploy.
        manualChunks: {
          vendor: ['react', 'react-dom'],
        },
      },
    },
    sourcemap: false,
    minify: 'esbuild',
    // Inline CSS/SVG assets smaller than 4 KB to reduce HTTP requests
    assetsInlineLimit: 4096,
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src'),
    },
  },
  // Dev server proxies to your local WordPress install
  server: {
    port: 3000,
    proxy: {
      '/wp-json': {
        target: 'http://localhost:8080', // ← change to your WP URL
        changeOrigin: true,
      },
    },
  },
});
