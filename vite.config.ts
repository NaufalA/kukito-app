import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.ico', 'apple-touch-icon.png', 'mask-icon.svg'],
      manifest: {
        name: 'Kukito! 🤌 - Smart Kitchen & Recipe AI',
        short_name: 'Kukito!',
        description: 'Smart kitchen pantry, equipment, and AI recipe assistant with automatic ingredient deduction',
        theme_color: '#0f172a',
        background_color: '#0f172a',
        display: 'standalone',
        orientation: 'portrait',
        // Let the OS open shared recipe / export .json files straight in the
        // installed PWA (client side consumes them via launchQueue)
        file_handlers: [
          {
            action: '/',
            accept: { 'application/json': ['.json'] },
            launch_type: 'navigate-client'
          }
        ],
        icons: [
          {
            src: 'kukito-192x192.png',
            sizes: '192x192',
            type: 'image/png'
          },
          {
            src: 'kukito-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any maskable'
          }
        ]
      }
    })
  ]
});
