import { sentryVitePlugin } from '@sentry/vite-plugin';
import tailwindcss from '@tailwindcss/vite';
import { tanstackRouter } from '@tanstack/router-plugin/vite';
import viteReact from '@vitejs/plugin-react';
import { createHash } from 'node:crypto';
import { URL, fileURLToPath } from 'node:url';
import { visualizer } from 'rollup-plugin-visualizer';
import { defineConfig, loadEnv } from 'vite';
import { compression } from 'vite-plugin-compression2';
import { VitePWA } from 'vite-plugin-pwa';

function resolveDevProxyTarget(
  env: Record<string, string>
): string | undefined {
  const explicitTarget =
    env.VITE_API_PROXY_TARGET?.trim() || env.API_PROXY_TARGET?.trim();
  if (explicitTarget) {
    return explicitTarget;
  }

  const openApiUrl = env.OPENAPI_URL?.trim();
  if (!openApiUrl) {
    return undefined;
  }

  try {
    return new URL(openApiUrl).origin;
  } catch {
    return undefined;
  }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const isAnalyzeEnabled = env.VITE_ANALYZE === 'true';
  const devProxyTarget = resolveDevProxyTarget(env);
  const buildHashSource =
    env.VITE_BUILD_HASH ||
    env.GITHUB_SHA ||
    env.VERCEL_GIT_COMMIT_SHA ||
    Date.now().toString();
  const buildHash = createHash('sha256')
    .update(buildHashSource)
    .digest('hex')
    .slice(0, 8);

  const sentryAuthToken = env.SENTRY_AUTH_TOKEN;
  const sentryOrg = env.SENTRY_ORG;
  const sentryProject = env.SENTRY_PROJECT;
  const isSentryConfigured = sentryAuthToken && sentryOrg && sentryProject;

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
          'favicon.ico',
          'favicon.svg',
          'favicon-32x32.png',
          'favicon-48x48.png',
          'apple-touch-icon.png',
          'pwa-64x64.png',
          'pwa-192x192.png',
          'pwa-512x512.png',
          'maskable-icon-512x512.png',
          'og-image.png',
          'manifest.json',
          'robots.txt',
          'sitemap.xml',
          '.well-known/security.txt'
        ],
        manifest: false,
        workbox: {
          cleanupOutdatedCaches: true,
          maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
          globPatterns: ['**/*.{js,css,html,ico,png,svg,webp,woff2}'],
          globIgnores: ['**/stats.html'],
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
                  'api.qrserver.com',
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
      ...(isSentryConfigured
        ? [
            sentryVitePlugin({
              org: sentryOrg,
              project: sentryProject,
              authToken: sentryAuthToken,
              release: {
                name: `naab-fe@${buildHash}`
              },
              sourcemaps: {
                filesToDeleteAfterUpload: ['./dist/**/*.map']
              },
              telemetry: false
            })
          ]
        : [])
    ],
    server: {
      host: true,
      port: Number(env.VITE_DEV_PORT || 3000),
      strictPort: true,
      proxy: devProxyTarget
        ? {
            '/api': {
              target: devProxyTarget,
              changeOrigin: true,
              cookieDomainRewrite: {
                '*': 'localhost'
              }
            }
          }
        : undefined
    },
    preview: {
      host: true,
      port: Number(env.VITE_PREVIEW_PORT || 4300),
      strictPort: true
    },
    resolve: {
      alias: [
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
      sourcemap: isSentryConfigured ? 'hidden' : false,
      rollupOptions: {
        output: {
          manualChunks: {
            'vendor-tanstack': [
              '@tanstack/react-query',
              '@tanstack/react-router',
              '@tanstack/react-table'
            ],
            'vendor-ui': ['radix-ui', 'motion'],
            'vendor-charts': ['recharts'],
            'vendor-sentry': ['@sentry/react']
          }
        }
      },
      chunkSizeWarningLimit: 2000
    }
  };
});
