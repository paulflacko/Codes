import { defineConfig } from 'vitest/config';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  base: process.env.BASE_PATH ?? '/',
  plugins: [
    VitePWA({
      registerType: 'autoUpdate',
      workbox: { globPatterns: ['**/*.{js,css,html,png,svg,wasm}'], maximumFileSizeToCacheInBytes: 3 * 1024 * 1024 },
      includeAssets: ['icon-192.png', 'icon-512.png'],
      manifest: {
        name: 'Codes – QR- & Barcode-Generator',
        short_name: 'Codes',
        description: 'QR-Codes und Barcodes im Browser erzeugen – offline, ohne Upload.',
        lang: 'de',
        theme_color: '#1f6feb',
        background_color: '#0f141a',
        display: 'standalone',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' },
        ],
      },
    }),
  ],
  build: { chunkSizeWarningLimit: 1200 },
  test: { include: ['tests/**/*.test.ts'] },
});
