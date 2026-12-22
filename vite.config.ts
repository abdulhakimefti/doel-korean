import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  base: './',
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'Doel Korean', short_name: 'Doel',
        description: 'কাজের জন্য কোরিয়ান, বাংলায়',
        lang: 'bn', display: 'standalone', start_url: './', scope: './',
        background_color: '#FAF8FC', theme_color: '#7A1040',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }
        ]
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png}', '**/*{bengali,latin}*.woff2'],
        maximumFileSizeToCacheInBytes: 4_000_000,
        runtimeCaching: [{
          urlPattern: /\.woff2$/, handler: 'CacheFirst',
          options: { cacheName: 'fonts', expiration: { maxEntries: 400 } }
        }]
      }
    })
  ]
})
