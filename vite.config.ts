import {copyFileSync, cpSync, existsSync} from 'node:fs';
import {resolve} from 'node:path';
import react from '@vitejs/plugin-react';
import {defineConfig} from 'vite';
import { cloudflare } from "@cloudflare/vite-plugin";

export default defineConfig({
  publicDir: 'public',
  plugins: [
    react(),
    cloudflare(),
    {
      name: 'copy-content-data',
      apply: 'build',
      writeBundle(options) {
        if (!options.dir) {
          throw new Error('Vite output directory is required to copy content.js');
        }
        copyFileSync(resolve(import.meta.dirname, 'content.js'), resolve(options.dir, 'content.js'));
        const rootAssetsDir = resolve(import.meta.dirname, 'assets');
        if (existsSync(rootAssetsDir)) {
          cpSync(rootAssetsDir, resolve(options.dir, 'assets'), { recursive: true });
        }
      },
    },
  ],
  server: {
    hmr: process.env.DISABLE_HMR !== 'true',
    watch: process.env.DISABLE_HMR === 'true' ? null : {},
  },
});