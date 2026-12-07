/// <reference lib="webworker" />

import { cleanupOutdatedCaches, createHandlerBoundToURL, precacheAndRoute } from 'workbox-precaching'
import { NavigationRoute, registerRoute } from 'workbox-routing'
import { receberArquivosCompartilhados } from './lib/biblioteca'
import { caminhoCompartilhado, campoCompartilhado } from './lib/formatosAudio'

declare const self: ServiceWorkerGlobalScope & {
  __WB_MANIFEST: Parameters<typeof precacheAndRoute>[0]
}

self.addEventListener('install', (evento) => evento.waitUntil(self.skipWaiting()))
self.addEventListener('activate', (evento) => evento.waitUntil(self.clients.claim()))

cleanupOutdatedCaches()
precacheAndRoute(self.__WB_MANIFEST)
registerRoute(new NavigationRoute(createHandlerBoundToURL('index.html')))

self.addEventListener('fetch', (evento) => {
  const destino = new URL(caminhoCompartilhado, self.registration.scope)
  if (evento.request.method === 'POST' && evento.request.url === destino.href) {
    evento.respondWith(receber(evento.request))
  }
})

async function receber(pedido: Request): Promise<Response> {
  const pagina = new URL('./', self.registration.scope)
  pagina.hash = 'acervo'

  try {
    const formulario = await pedido.formData()
    const arquivos = formulario.getAll(campoCompartilhado).filter((item): item is File => item instanceof File && item.name !== '')
    if (arquivos.length === 0) {
      pagina.searchParams.set('compartilhamento', 'sem-arquivos')
    } else {
      await receberArquivosCompartilhados(arquivos)
      pagina.searchParams.set('compartilhamento', 'recebido')
    }
  } catch (falha) {
    pagina.searchParams.set('compartilhamento',
      falha instanceof DOMException && falha.name === 'QuotaExceededError' ? 'sem-espaco' : 'falhou')
  }

  return Response.redirect(pagina.href, 303)
}
