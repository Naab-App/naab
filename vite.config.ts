import tailwindcss from '@tailwindcss/vite';
import { tanstackRouter } from '@tanstack/router-plugin/vite';
import viteReact from '@vitejs/plugin-react';
import { createHash } from 'node:crypto';
import { URL, fileURLToPath } from 'node:url';
import { visualizer } from 'rollup-plugin-visualizer';
import { defineConfig, loadEnv } from 'vite';
import { compression } from 'vite-plugin-compression2';
import { VitePWA } from 'vite-plugin-pwa';
import { appAssetsManifestPlugin } from './scripts/build/app-assets-manifest';

function originFromEnvUrl(value: string | undefined): string | null {
  if (!value?.trim()) {
    return null;
  }

  try {
    return new URL(value).origin;
  } catch {
    return null;
  }
}

function createRemoteImageMatcher(origins: readonly string[]) {
  const originList = JSON.stringify([...new Set(origins)].sort());

  return new Function(
    '{ request, url }',
    `return request.destination === 'image' && ${originList}.includes(url.origin);`
  ) as (context: { request: Request; url: URL }) => boolean;
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const isAnalyzeEnabled = env.VITE_ANALYZE === 'true';
  const isPreviewBuild = mode === 'preview';
  const remoteImageOrigins = [
    originFromEnvUrl(env.VITE_CONVEX_URL),
    originFromEnvUrl(env.VITE_CONVEX_SITE_URL),
    'https://api.qrserver.com',
    'https://purecatamphetamine.github.io'
  ].filter((origin): origin is string => origin !== null);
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
      tanstackRouter({
        target: 'react',
        autoCodeSplitting: false
      }),
      viteReact({
        babel: {
          plugins: ['babel-plugin-react-compiler']
        }
      }),
      tailwindcss(),
      appAssetsManifestPlugin(),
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
          globIgnores: ['**/stats.html'],
          navigateFallback: 'index.html',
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
              urlPattern: createRemoteImageMatcher(remoteImageOrigins),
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
      })
    ],
    server: {
      host: true,
      port: Number(env.VITE_DEV_PORT || 3000),
      strictPort: true
    },
    preview: {
      host: true,
      port: Number(env.VITE_PREVIEW_PORT || 4300),
      strictPort: true
    },
    // Align with `server.ts`: Vite’s preview static server does not set cache headers; Lighthouse
    // will flag "Use efficient cache lifetimes" for /assets/* without this.
    configurePreviewServer: (server) => {
      server.middlewares.use((req, res, next) => {
        const pathname = req.url?.split('?')[0] ?? '';
        if (pathname.startsWith('/assets/')) {
          res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
        }
        next();
      });
    },
    resolve: {
      alias: [
        {
          find: '@convex-be',
          replacement: fileURLToPath(
            new URL('../naab-be/convex', import.meta.url)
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
          find: '@shared',
          replacement: fileURLToPath(new URL('../shared', import.meta.url))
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
      rollupOptions: {
        output: {
          manualChunks: (id: string) => {
            const normalizedId = id.replaceAll('\\', '/');

            if (
              normalizedId.includes('/node_modules/react/') ||
              normalizedId.includes('/node_modules/react-dom/') ||
              normalizedId.includes('/node_modules/scheduler/') ||
              normalizedId.includes('/node_modules/use-sync-external-store/')
            ) {
              return 'vendor-react';
            }

            if (
              normalizedId.includes('/node_modules/@tanstack/react-router/') ||
              normalizedId.includes('/node_modules/@tanstack/react-table/')
            ) {
              return 'vendor-tanstack';
            }

            if (
              normalizedId.includes('/node_modules/radix-ui/') ||
              normalizedId.includes('/node_modules/motion/')
            ) {
              return 'vendor-ui';
            }
          }
        }
      },
      chunkSizeWarningLimit: 2000
    }
  };
});
