import { useEffect, useState } from 'react'

declare const __VERSAO_APP__: string
const CHAVE_VERSAO = 'sirene.versao-instalada'

export function usarAtualizacao(): boolean {
  const [aviso, definirAviso] = useState(false)

  useEffect(() => {
    if (import.meta.env.DEV || !('serviceWorker' in navigator)) return

    const workers = navigator.serviceWorker
    let jaControlado = Boolean(workers.controller)
    let recargaAdiada = false

    try {
      const versaoAnterior = localStorage.getItem(CHAVE_VERSAO)
      if (versaoAnterior ? versaoAnterior !== __VERSAO_APP__ : jaControlado) definirAviso(true)
      localStorage.setItem(CHAVE_VERSAO, __VERSAO_APP__)
    } catch {
      // A instalação funciona mesmo se o armazenamento do aviso estiver indisponível.
    }

    function aoAtualizar() {
      if (!jaControlado) {
        jaControlado = true
        return
      }

      const audioTocando = Array.from(document.querySelectorAll('audio')).some((audio) => !audio.paused)
      recargaAdiada ||= audioTocando || document.querySelector('[data-operacao-pendente]') !== null
      if (!recargaAdiada) window.location.reload()
    }

    workers.addEventListener('controllerchange', aoAtualizar)
    void workers.register('./sw.js', { scope: './' }).catch(() => {
      // Sem service worker, a versão atual continua disponível enquanto houver rede.
    })
    return () => workers.removeEventListener('controllerchange', aoAtualizar)
  }, [])

  useEffect(() => {
    if (!aviso) return
    const prazo = window.setTimeout(() => definirAviso(false), 5500)
    return () => window.clearTimeout(prazo)
  }, [aviso])

  return aviso
}
