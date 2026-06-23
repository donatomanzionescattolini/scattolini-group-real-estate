import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react-swc';
import { VitePWA } from 'vite-plugin-pwa';

// Single source of truth for the remote media host. Override per-environment
// with VITE_MEDIA_BASE_URL to migrate off the legacy (closed) AWS S3 bucket.
const MEDIA_BASE = (process.env.VITE_MEDIA_BASE_URL || 'https://pagina-mama.s3.amazonaws.com').replace(/\/+$/, '');

/** Escape a string for safe use inside a RegExp. */
function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Matches the configured media host (and the legacy bucket as a fallback). */
const mediaHostPattern = new RegExp(
  `^(${escapeRegExp(MEDIA_BASE)}|https://pagina-mama\\.s3\\.amazonaws\\.com)/.*`,
  'i',
);

/** Replace the `__MEDIA_BASE__` placeholder in index.html at build time. */
function mediaBaseHtmlPlugin() {
  return {
    name: 'inject-media-base',
    transformIndexHtml(html: string) {
      return html.replaceAll('__MEDIA_BASE__', MEDIA_BASE);
    },
  };
}

export default defineConfig({
  plugins: [
    react(),
    mediaBaseHtmlPlugin(),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: 'auto',
      includeAssets: ['favicon-32x32.png', 'apple-touch-icon.png'],
      manifest: {
        name: 'Scattolini Group — South Florida Real Estate',
        short_name: 'Scattolini',
        description:
          'Boutique South Florida real estate: luxury developments, waterfront living, and market-led advisory.',
        lang: 'es',
        theme_color: '#0E2D2F',
        background_color: '#0E2D2F',
        display: 'standalone',
        orientation: 'portrait',
        scope: '/',
        start_url: '/',
        icons: [
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          { src: 'pwa-maskable-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2}'],
        navigateFallback: '/index.html',
        // Let Vercel serverless routes pass through to the network.
        navigateFallbackDenylist: [/^\/api/],
        runtimeCaching: [
          {
            // Host-agnostic: cache remotely hosted media regardless of which
            // provider VITE_MEDIA_BASE_URL points at (Supabase, R2, CDN, …).
            urlPattern: mediaHostPattern,
            handler: 'CacheFirst',
            options: {
              cacheName: 'sg-remote-images',
              expiration: { maxEntries: 250, maxAgeSeconds: 60 * 60 * 24 * 30 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
          {
            urlPattern: /^https:\/\/fonts\.(googleapis|gstatic)\.com\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'sg-google-fonts',
              expiration: { maxEntries: 30, maxAgeSeconds: 60 * 60 * 24 * 365 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
        ],
      },
      devOptions: { enabled: false },
    }),
  ],
});
