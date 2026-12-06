import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

export const iconesPwa = [
  { src: 'icones/icone-192.png', sizes: '192x192', type: 'image/png' },
  { src: 'icones/icone-512.png', sizes: '512x512', type: 'image/png' },
  { src: 'icones/icone-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
]

const base = '/sirene/'

export default defineConfig({
  base,
  // O Pages pode usar a capitalização do nome do repositório na rota pública.
  experimental: { renderBuiltUrl: () => ({ relative: true }) },
  plugins: [
    react(),
    {
      name: 'sirene-caminhos-relativos',
      apply: 'build',
      transformIndexHtml: {
        order: 'post',
        handler(html) {
          return html.replaceAll(`src="${base}`, 'src="./').replaceAll(`href="${base}`, 'href="./')
        },
      },
    },
    VitePWA({
      registerType: 'prompt',
      buildBase: './',
      scope: './',
      manifest: {
        id: './',
        name: 'Sirène',
        short_name: 'Sirène',
        description: 'Meu espaço de prática musical.',
        lang: 'pt-BR',
        start_url: './',
        scope: './',
        display: 'standalone',
        theme_color: '#0B0B0F',
        background_color: '#0B0B0F',
        icons: iconesPwa,
      },
      workbox: { clientsClaim: true, globPatterns: ['**/*.{html,js,css,woff2,png,svg}'] },
    }),
  ],
})
