import tailwindcss from '@tailwindcss/vite';
import { tanstackRouter } from '@tanstack/router-plugin/vite';
import viteReact from '@vitejs/plugin-react';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { URL, fileURLToPath } from 'node:url';
import { visualizer } from 'rollup-plugin-visualizer';
import { defineConfig, loadEnv } from 'vite';
import { compression } from 'vite-plugin-compression2';
import { VitePWA } from 'vite-plugin-pwa';
import { appVersionManifestPlugin } from './scripts/build/app-version-manifest';
import { ensureConvexDistPlugin } from './scripts/build/ensure-convex-dist';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const isAnalyzeEnabled = env.VITE_ANALYZE === 'true';
  const isPreviewBuild = mode === 'preview';
  const buildHashSource =
    env.VITE_BUILD_HASH ||
    env.GITHUB_SHA ||
    env.VERCEL_GIT_COMMIT_SHA ||
    Date.now().toString();
  const buildHash = createHash('sha256')
    .update(buildHashSource)
    .digest('hex')
    .slice(0, 8);

  return {
    define: {
      'import.meta.env.VITE_BUILD_HASH': JSON.stringify(buildHash)
    },
    plugins: [
      ensureConvexDistPlugin(),
      tanstackRouter({
        target: 'react',
        autoCodeSplitting: true
      }),
      viteReact({
        babel: {
          plugins: ['babel-plugin-react-compiler']
        }
      }),
      tailwindcss(),
      appVersionManifestPlugin(buildHash),
      compression({ algorithms: ['gzip'] }),
      compression({
        algorithms: ['brotliCompress'],
        filename: '[path][base].br'
      }),
      ...(isAnalyzeEnabled
        ? [
            visualizer({
              filename: 'dist/stats.html',
              gzipSize: true,
              brotliSize: true
            })
          ]
        : []),
      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: [
          'manifest.json',
          'robots.txt',
          'sitemap.xml',
          '.well-known/security.txt'
        ],
        manifest: false,
        workbox: {
          cleanupOutdatedCaches: true,
          maximumFileSizeToCacheInBytes: 8 * 1024 * 1024,
          globPatterns: ['**/*.{js,css,html,json,ico,png,svg,webp,woff,woff2}'],
          globIgnores: [
            '**/stats.html',
            '**/version.json'
          ],
          navigateFallback: '/index.html',
          runtimeCaching: [
            {
              urlPattern: /\/assets\/.*\.(?:js|css)$/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'app-assets-cache',
                expiration: {
                  maxEntries: 250,
                  maxAgeSeconds: 60 * 60 * 24 * 365
                },
                cacheableResponse: {
                  statuses: [0, 200]
                }
              }
            },
            {
              urlPattern: /\/assets\/.*\.(?:woff2?|ttf)$/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'font-cache',
                expiration: {
                  maxEntries: 40,
                  maxAgeSeconds: 60 * 60 * 24 * 30
                },
                cacheableResponse: {
                  statuses: [0, 200]
                }
              }
            },
            {
              urlPattern: ({ request, url }) =>
                request.destination === 'image' &&
                [
                  'naap-s3.s3.eu-north-1.amazonaws.com',
                  'purecatamphetamine.github.io'
                ].includes(url.hostname),
              handler: 'StaleWhileRevalidate',
              options: {
                cacheName: 'remote-image-cache',
                expiration: {
                  maxEntries: 300,
                  maxAgeSeconds: 60 * 60 * 24 * 30
                },
                cacheableResponse: {
                  statuses: [0, 200]
                }
              }
            }
          ]
        }
      }),
      {
        name: 'naab-ignore-convex-generated-hmr',
        handleHotUpdate({ file }) {
          if (
            file.includes('convex-dist\\convex\\_generated') ||
            file.includes('convex-dist/convex/_generated')
          ) {
            return [];
          }
        }
      }
    ],
    server: {
      host: true,
      port: Number(env.VITE_DEV_PORT || 3000),
      strictPort: true,
      watch: {
        ignored: ['**/convex-dist/convex/_generated/**']
      }
    },
    preview: {
      host: true,
      port: Number(env.VITE_PREVIEW_PORT || 4300),
      strictPort: false
    },
    configurePreviewServer: (server) => {
      server.middlewares.use((req, res, next) => {
        const pathname = req.url?.split('?')[0] ?? '';
        if (pathname.startsWith('/assets/')) {
          res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
        } else if (
          pathname === '/' ||
          pathname === '/index.html' ||
          pathname === '/version.json'
        ) {
          res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
        }
        next();
      });
    },
    resolve: {
      alias: [
        {
          find: '@convex-be',
          replacement: fileURLToPath(
            new URL('./convex-dist/convex', import.meta.url)
          )
        },
        {
          find: /^sonner$/,
          replacement: fileURLToPath(
            new URL('./src/components/ui/sonner.tsx', import.meta.url)
          )
        },
        {
          find: /^sonner-original$/,
          replacement: fileURLToPath(
            new URL('./node_modules/sonner/dist/index.mjs', import.meta.url)
          )
        },
        {
          find: '@',
          replacement: fileURLToPath(new URL('./src', import.meta.url))
        }
      ]
    },
    optimizeDeps: {
      include: ['zustand/react/shallow', '@phosphor-icons/react']
    },
    build: {
      target: 'esnext',
      minify: 'esbuild',
      sourcemap: isPreviewBuild,
      chunkSizeWarningLimit: 2000
    }
  };
});
