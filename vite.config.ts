import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg', 'apple-touch-icon.png'],
      // Polices locales incluses dans le cache hors ligne.
      // `/__/` est servi par Firebase Hosting (retour de la connexion Google) : le service
      // worker ne doit pas y répondre par l'application.
      workbox: { globPatterns: ['**/*.{js,mjs,css,html,svg,woff2,png}'], navigateFallbackDenylist: [/^\/__\//] },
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
        // Android : « Partager » vers le QG ouvre l'ajout d'une recette (iOS : voir docs/menu-instagram.md).
        share_target: { action: '/menu/ajouter', method: 'GET', params: { title: 'titre', text: 'texte', url: 'lien' } },
        icons: [
          { src: 'icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' },
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any maskable' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' },
        ],
      },
    }),
  ],
})
