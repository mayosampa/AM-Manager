import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import path from 'path';
import {defineConfig, type Plugin} from 'vite';
import { fetchFederationPage } from './api/_fedProxyCore.js';

/** Dev-only: replica `api/fed-proxy.js` (Vercel) dentro del servidor de Vite. */
const federationProxyDev = (): Plugin => ({
  name: 'federation-proxy-dev',
  configureServer(server) {
    server.middlewares.use('/api/fed-proxy', async (req, res) => {
      const target = new URL(req.url || '', 'http://localhost').searchParams.get('url');
      try {
        const html = await fetchFederationPage(target);
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        res.end(html);
      } catch (err: any) {
        res.statusCode = err?.status || 500;
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.end(
          JSON.stringify({
            error: err?.message || 'Error leyendo la competición.',
            ...(err?.upstreamStatus !== undefined && err?.upstreamStatus !== null
              ? { upstreamStatus: err.upstreamStatus }
              : {}),
            ...(err?.reason ? { reason: err.reason } : {}),
          })
        );
      }
    });
  },
});

export default defineConfig(() => {
  return {
    plugins: [
      react(), 
      tailwindcss(),
      federationProxyDev(),
      VitePWA({
        registerType: 'autoUpdate',
        // Force the new SW to take control immediately on update
        injectRegister: 'auto',
        workbox: {
          // Skip waiting so new SW activates the moment it's installed
          skipWaiting: true,
          clientsClaim: true,
          navigateFallbackDenylist: [/^\/api\//],
          // NetworkFirst for all app shell assets:
          // Always tries the network first → picks up new deploys immediately.
          // Falls back to cache only if offline (timeout 5s).
          runtimeCaching: [
            {
              // HTML + JS + CSS → NetworkFirst
              urlPattern: ({ request }: { request: Request }) =>
                request.destination === 'document' ||
                request.destination === 'script'  ||
                request.destination === 'style',
              handler: 'NetworkFirst' as const,
              options: {
                cacheName: 'app-shell-v7',
                networkTimeoutSeconds: 5,
                expiration: {
                  maxEntries: 80,
                  maxAgeSeconds: 24 * 60 * 60, // 1 day
                },
                cacheableResponse: { statuses: [0, 200] },
              },
            },
            {
              // Images & fonts → CacheFirst (stable assets)
              urlPattern: ({ request }: { request: Request }) =>
                request.destination === 'image' ||
                request.destination === 'font',
              handler: 'CacheFirst' as const,
              options: {
                cacheName: 'static-assets-v2',
                expiration: {
                  maxEntries: 60,
                  maxAgeSeconds: 7 * 24 * 60 * 60, // 7 days
                },
                cacheableResponse: { statuses: [0, 200] },
              },
            },
          ],
        },
        manifest: {
          name: 'AM Manager',
          short_name: 'AM Manager',
          description: 'Software Profesional de Gestión Táctica y Deportiva',
          theme_color: '#FFFFFF',
          background_color: '#F8FAFC',
          display: 'standalone',
          icons: [
            {
              src: '/am-logo.svg?v=2',
              sizes: '512x512',
              type: 'image/svg+xml',
              purpose: 'any',
            },
            {
              src: '/pwa-192x192.png?v=2',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-512x512.png?v=2',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-512x512.png?v=2',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },
        devOptions: {
          enabled: false, // No SW en dev → evita caché obsoleta durante desarrollo
        }
      })
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    build: {
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (id.includes('node_modules')) {
              if (id.includes('react') || id.includes('react-dom')) {
                return 'vendor-react';
              }
              if (id.includes('@supabase')) {
                return 'vendor-supabase';
              }
              if (id.includes('lucide-react')) {
                return 'vendor-icons';
              }
              if (id.includes('date-fns')) {
                return 'vendor-dates';
              }
              if (id.includes('dexie')) {
                return 'vendor-dexie';
              }
            }
          },
        },
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify — file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
