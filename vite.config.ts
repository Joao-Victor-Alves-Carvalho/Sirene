import { readFileSync } from 'node:fs'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'
import { destinoCompartilhamento } from './src/lib/formatosAudio.ts'

// Ícones e cores vêm de public/renaissance/marca/manifest.partial.json, o recorte oficial do Renaissance.
export const iconesPwa = [
  { src: 'renaissance/marca/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
  { src: 'renaissance/marca/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
  { src: 'renaissance/marca/maskable-192.png', sizes: '192x192', type: 'image/png', purpose: 'maskable' },
  { src: 'renaissance/marca/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
  { src: 'renaissance/marca/monochrome-512.png', sizes: '512x512', type: 'image/png', purpose: 'monochrome' },
]

const base = '/sirene/'
const pacote = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as { version: string }

export const modoAtualizacaoPwa = 'autoUpdate'

export default defineConfig(({ mode }) => ({
  base: mode === 'android' ? './' : base,
  // O APK leva os arquivos do app dentro dele e dispensa o service worker.
  build: { outDir: mode === 'android' ? 'dist-android' : 'dist' },
  define: { __VERSAO_APP__: JSON.stringify(pacote.version) },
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
    mode !== 'android' && VitePWA({
      registerType: modoAtualizacaoPwa,
      injectRegister: false,
      strategies: 'injectManifest',
      srcDir: 'src',
      filename: 'sw.ts',
      buildBase: './',
      scope: './',
      manifest: {
        id: './',
        name: 'Sirene',
        short_name: 'Sirene',
        description: 'Aprendizado musical e prática de instrumentos.',
        lang: 'pt-BR',
        start_url: './',
        scope: './',
        display: 'standalone',
        theme_color: '#FFFDF8',
        background_color: '#FAF6ED',
        icons: iconesPwa,
        share_target: destinoCompartilhamento,
      },
      injectManifest: { globPatterns: ['**/*.{html,js,css,woff2,png,svg,webp}'] },
    }),
  ],
}))
