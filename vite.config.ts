import {defineConfig, loadEnv} from 'vite';
import react from '@vitejs/plugin-react-swc';
import {VitePWA} from 'vite-plugin-pwa';

export default defineConfig(({mode}) => {
    const mediaBase = (loadEnv(mode, '.', 'VITE_').VITE_MEDIA_BASE_URL || 'https://pagina-mama.s3.amazonaws.com').replace(/\/+$/, '');
    const mediaPattern = new RegExp('^' + mediaBase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '/.*', 'i');
    return {
        build: {
            rollupOptions: {
                output: {
                    // Split the bundle for better caching & parallel loading:
                    //  - react-vendor: framework code that changes only on dependency bumps
                    //  - icons: lucide icon components
                    //  - site-data: large generated/static catalogs (media manifest, projects, areas)
                    manualChunks(id: string) {
                        if (/[\\/]node_modules[\\/](react|react-dom|react-router|react-router-dom|scheduler)[\\/]/.test(id)) {
                            return 'react-vendor';
                        }
                        if (/[\\/]node_modules[\\/]lucide-react[\\/]/.test(id)) {
                            return 'icons';
                        }
                        if (/[\\/]src[\\/]data[\\/](media-manifest|projects|areas)\.ts/.test(id)) {
                            return 'site-data';
                        }
                    },
                },
            },
        },
        plugins: [
            {
                name: 'media-origin-hints',
                transformIndexHtml: (html: string) => html.split('https://pagina-mama.s3.amazonaws.com').join(mediaBase),
            },
            react(),
            VitePWA({
                registerType: 'autoUpdate',
                injectRegister: 'auto',
                includeAssets: [
                    'favicon.ico',
                    'favicon-16x16.png',
                    'favicon-32x32.png',
                    'favicon-48x48.png',
                    'apple-touch-icon.png',
                    'icon-192.png',
                    'icon-512.png',
                ],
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
                        {src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png'},
                        {src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png'},
                        {src: 'pwa-maskable-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable'},
                    ],
                },
                workbox: {
                    globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2}'],
                    navigateFallback: '/index.html',
                    // Let Vercel serverless routes pass through to the network.
                    navigateFallbackDenylist: [/^\/api/],
                    runtimeCaching: [
                        {
                            urlPattern: mediaPattern,
                            handler: 'CacheFirst',
                            options: {
                                cacheName: 'sg-remote-images',
                                expiration: {maxEntries: 250, maxAgeSeconds: 60 * 60 * 24 * 30},
                                cacheableResponse: {statuses: [0, 200]},
                            },
                        },
                        {
                            urlPattern: /^https:\/\/fonts\.(googleapis|gstatic)\.com\/.*/i,
                            handler: 'CacheFirst',
                            options: {
                                cacheName: 'sg-google-fonts',
                                expiration: {maxEntries: 30, maxAgeSeconds: 60 * 60 * 24 * 365},
                                cacheableResponse: {statuses: [0, 200]},
                            },
                        },
                    ],
                },
                devOptions: {enabled: false},
            }),
        ],
    };
});
