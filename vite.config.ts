import {createHash} from 'node:crypto';
import {copyFileSync, cpSync, existsSync, readdirSync, readFileSync, writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import react from '@vitejs/plugin-react';
import {defineConfig} from 'vite';
import { cloudflare } from "@cloudflare/vite-plugin";

export default defineConfig(({ command, isPreview }) => ({
  publicDir: 'public',
  ...(isPreview ? { build: { outDir: '.cloudflare/output/v1/workers/default/assets' } } : {}),
  plugins: [
    react(),
    ...(command === 'build' ? [cloudflare()] : []),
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

        const swPath = resolve(options.dir, 'sw.js');
        if (existsSync(swPath)) {
          const precacheUrls = new Set([
            '/',
            '/index.html',
            '/content.js',
            '/favicon.svg',
            '/electrohub-logo.svg',
            '/manifest.webmanifest',
          ]);
          const builtAssetsDir = resolve(options.dir, 'assets');
          if (existsSync(builtAssetsDir)) {
            for (const entry of readdirSync(builtAssetsDir)) {
              precacheUrls.add(`/assets/${entry}`);
            }
          }
          const sortedUrls = Array.from(precacheUrls).sort();
          const hash = createHash('sha256')
            .update(sortedUrls.join('|'))
            .update(readFileSync(resolve(options.dir, 'index.html')))
            .update(readFileSync(resolve(options.dir, 'content.js')))
            .update(readFileSync(swPath))
            .digest('hex')
            .slice(0, 12);

          let swSource = readFileSync(swPath, 'utf8');
          swSource = swSource
            .replace("'__EH_CACHE_VERSION__'", JSON.stringify(hash))
            .replace('__EH_PRECACHE_URLS__', JSON.stringify(sortedUrls));
          writeFileSync(swPath, swSource, 'utf8');
        }
      },
    },
  ],
  server: {
    host: '0.0.0.0',
    port: 3000,
    allowedHosts: true,
    hmr: process.env.DISABLE_HMR !== 'true',
    watch: process.env.DISABLE_HMR === 'true' ? null : {},
  },
}));
