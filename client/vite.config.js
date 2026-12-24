import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import { fileURLToPath, URL } from 'node:url';
import path from 'node:path';

const root = fileURLToPath(new URL('.', import.meta.url));
const projectRoot = path.resolve(root, '..');

// GitHub Pages publishes project sites under /<repository>/, while local
// development and user sites are served from /. Derive the correct base path
// in CI so the same source works in both environments.
const repository = process.env.GITHUB_REPOSITORY?.split('/')[1];
const defaultBase = process.env.GITHUB_ACTIONS && repository && !repository.endsWith('.github.io')
  ? `/${repository}/`
  : '/';
const base = process.env.VITE_BASE_PATH || defaultBase;

export default defineConfig({
  root,
  base,
  plugins: [vue()],
  resolve: {
    alias: {
      '@': path.resolve(root, 'src'),
      '@shared': path.resolve(projectRoot, 'shared'),
    },
  },
  server: {
    port: 5173,
    strictPort: true,
    proxy: {
      '/api': { target: 'http://127.0.0.1:3210', changeOrigin: true },
      '/uploads': { target: 'http://127.0.0.1:3210', changeOrigin: true },
    },
    watch: {
      ignored: ['**/.*.tmpdir/**', '**/*.tmp'],
    },
    fs: { allow: [projectRoot] },
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    chunkSizeWarningLimit: 1600,
    rollupOptions: {
      output: {
        manualChunks: {
          three: ['three'],
          charts: ['echarts/core', 'echarts/charts', 'echarts/components', 'echarts/renderers'],
          element: ['element-plus'],
        },
      },
    },
  },
});

