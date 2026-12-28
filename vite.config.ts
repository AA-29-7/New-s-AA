import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg'],
      // Polices locales incluses dans le cache hors ligne.
      // `/__/` est servi par Firebase Hosting (retour de la connexion Google) : le service
      // worker ne doit pas y répondre par l'application.
      workbox: { globPatterns: ['**/*.{js,css,html,svg,woff2}'], navigateFallbackDenylist: [/^\/__\//] },
      manifest: {
        name: 'Le QG',
        short_name: 'Le QG',
        description: 'Interface privée de couple : habitudes, carnet, journal, bobine.',
        lang: 'fr',
        theme_color: '#ecdfd1',
        background_color: '#ecdfd1',
        display: 'standalone',
        orientation: 'portrait',
        start_url: '/',
        icons: [
          { src: 'icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any maskable' },
        ],
      },
    }),
  ],
})
