import react from '@vitejs/plugin-react';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig, type Plugin } from 'vite';

const dir = path.dirname(fileURLToPath(import.meta.url));
const fromPreview = path.resolve(dir, 'index.html');

function singleReact(): Plugin {
  return {
    name: 'single-react',
    enforce: 'pre',
    async resolveId(id, _importer, options) {
      if (options?.custom?.singleReact) {
        return null;
      }
      const pkg = id.startsWith('@')
        ? id.split('/').slice(0, 2).join('/')
        : id.split('/')[0];
      if (pkg !== 'react' && pkg !== 'react-dom') {
        return null;
      }
      return this.resolve(id, fromPreview, {
        skipSelf: true,
        custom: { singleReact: true },
      });
    },
  };
}

export default defineConfig({
  plugins: [singleReact(), react()],
  resolve: {
    dedupe: ['react', 'react-dom'],
    alias: [
      {
        find: /^react-native$/,
        replacement: path.resolve(dir, 'node_modules/react-native-web'),
      },
    ],
    extensions: [
      '.web.tsx',
      '.web.ts',
      '.web.jsx',
      '.web.js',
      '.tsx',
      '.ts',
      '.jsx',
      '.js',
      '.json',
    ],
  },
  define: {
    global: 'globalThis',
    __DEV__: JSON.stringify(process.env.NODE_ENV !== 'production'),
    'process.env.NODE_ENV': JSON.stringify(
      process.env.NODE_ENV ?? 'development',
    ),
  },
  optimizeDeps: {
    include: ['react', 'react-dom', 'react-dom/client', 'react-native'],
    esbuildOptions: {
      resolveExtensions: [
        '.web.tsx',
        '.web.ts',
        '.web.jsx',
        '.web.js',
        '.tsx',
        '.ts',
        '.jsx',
        '.js',
      ],
    },
  },
  server: {
    host: '127.0.0.1',
    port: 4173,
    fs: {
      allow: [path.resolve(dir, '..')],
    },
  },
  preview: {
    host: '127.0.0.1',
    port: 4173,
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
  },
});
