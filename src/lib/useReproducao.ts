import { useCallback, useEffect, useRef, useState } from 'react'
import { obterAudio, type Faixa } from './biblioteca'

export function useReproducao(faixas: Faixa[]) {
  const elemento = useRef<HTMLAudioElement>(null)
  const fonte = useRef<{ id: string; url: string } | undefined>(undefined)
  const pedido = useRef(0)
  const alvoAtual = useRef<string>(undefined)
  const [id, definirId] = useState<string>()
  const [tocando, definirTocando] = useState(false)
  const [posicao, definirPosicao] = useState(0)
  const [carregando, definirCarregando] = useState(false)
  const [erro, definirErro] = useState('')

  const indice = faixas.findIndex((faixa) => faixa.id === id)
  const atual = faixas[indice]
  const anterior = indice > 0 ? faixas[indice - 1] : undefined
  const proxima = indice >= 0 ? faixas[indice + 1] : faixas[0]

  useEffect(() => {
    const audio = elemento.current
    return () => {
      pedido.current += 1
      audio?.pause()
      if (fonte.current) URL.revokeObjectURL(fonte.current.url)
      fonte.current = undefined
    }
  }, [])

  const tocar = useCallback(async (alvo?: string) => {
    const audio = elemento.current
    const faixa = alvo ?? fonte.current?.id
    if (!audio || !faixa) return

    const solicitacao = ++pedido.current
    definirErro('')
    alvoAtual.current = faixa
    definirId(faixa)

    if (fonte.current?.id !== faixa) {
      audio.pause()
      definirPosicao(0)
      definirCarregando(true)

      try {
        const arquivo = await obterAudio(faixa)
        if (pedido.current !== solicitacao) return
        if (!arquivo) throw new Error('Áudio indisponível')

        const url = URL.createObjectURL(arquivo)
        audio.src = url
        if (fonte.current) URL.revokeObjectURL(fonte.current.url)
        fonte.current = { id: faixa, url }
      } catch {
        if (pedido.current !== solicitacao) return
        alvoAtual.current = fonte.current?.id
        definirId(alvoAtual.current)
        definirPosicao(audio.currentTime)
        definirErro('Não foi possível abrir esta faixa.')
        return
      } finally {
        if (pedido.current === solicitacao) definirCarregando(false)
      }
    } else {
      definirCarregando(false)
    }

    try {
      await audio.play()
    } catch (falha) {
      if (pedido.current !== solicitacao) return
      definirErro(falha instanceof DOMException && falha.name === 'NotAllowedError'
        ? 'Toque em Reproduzir para começar a ouvir.'
        : 'O navegador não conseguiu reproduzir esta faixa.')
    }
  }, [])

  const pausar = useCallback(() => {
    pedido.current += 1
    elemento.current?.pause()
    alvoAtual.current = fonte.current?.id
    definirId(alvoAtual.current)
    definirCarregando(false)
  }, [])

  const buscar = useCallback((tempo: number) => {
    const audio = elemento.current
    if (!audio || !Number.isFinite(audio.duration) || !Number.isFinite(tempo)) return

    audio.currentTime = Math.min(audio.duration, Math.max(0, tempo))
    definirPosicao(audio.currentTime)
  }, [])

  const parar = useCallback(() => {
    pausar()
    buscar(0)
  }, [pausar, buscar])

  function liberar(idExcluido: string) {
    if (idExcluido !== alvoAtual.current && idExcluido !== fonte.current?.id) return

    pedido.current += 1
    const audio = elemento.current
    audio?.pause()
    audio?.removeAttribute('src')
    audio?.load()
    if (fonte.current) URL.revokeObjectURL(fonte.current.url)
    fonte.current = undefined
    alvoAtual.current = undefined
    definirId(undefined)
    definirPosicao(0)
    definirTocando(false)
    definirCarregando(false)
  }

  useEffect(() => {
    if (!navigator.mediaSession || !atual || typeof MediaMetadata !== 'function') return

    const sessao = navigator.mediaSession
    sessao.metadata = new MediaMetadata({
      title: atual.titulo,
      album: 'Acervo do Sirène',
      artwork: [
        { src: new URL(`${import.meta.env.BASE_URL}icones/icone-192.png`, window.location.origin).href, sizes: '192x192', type: 'image/png' },
        { src: new URL(`${import.meta.env.BASE_URL}icones/icone-512.png`, window.location.origin).href, sizes: '512x512', type: 'image/png' },
      ],
    })
    const comandos: [MediaSessionAction, MediaSessionActionHandler | null][] = [
      ['play', () => void tocar(atual.id)],
      ['pause', pausar],
      ['stop', parar],
      ['previoustrack', anterior ? () => void tocar(anterior.id) : null],
      ['nexttrack', proxima ? () => void tocar(proxima.id) : null],
      ['seekbackward', ({ seekOffset }) => buscar((elemento.current?.currentTime ?? 0) - (seekOffset ?? 10))],
      ['seekforward', ({ seekOffset }) => buscar((elemento.current?.currentTime ?? 0) + (seekOffset ?? 10))],
      ['seekto', ({ seekTime }) => { if (seekTime !== undefined) buscar(seekTime) }],
    ]

    function definirComando(acao: MediaSessionAction, funcao: MediaSessionActionHandler | null) {
      try {
        sessao.setActionHandler(acao, funcao)
      } catch {
        // O navegador pode oferecer apenas parte dos controles.
      }
    }

    for (const [acao, funcao] of comandos) definirComando(acao, funcao)
    return () => {
      for (const [acao] of comandos) definirComando(acao, null)
      sessao.metadata = null
    }
  }, [atual, anterior, proxima, tocar, pausar, parar, buscar])

  useEffect(() => {
    if (!navigator.mediaSession) return

    if (!atual) navigator.mediaSession.setPositionState?.()
    navigator.mediaSession.playbackState = atual ? (tocando ? 'playing' : 'paused') : 'none'
    return () => { navigator.mediaSession.playbackState = 'none' }
  }, [atual, tocando])

  function atualizarPosicao() {
    const audio = elemento.current
    if (!audio || !Number.isFinite(audio.duration) || audio.duration <= 0) return

    definirPosicao(audio.currentTime)
    navigator.mediaSession?.setPositionState?.({
      duration: audio.duration,
      position: Math.min(audio.currentTime, audio.duration),
      playbackRate: audio.playbackRate,
    })
  }

  return {
    elemento, atual, anterior, proxima, carregando, posicao, tocando, erro,
    tocar, pausar, buscar, liberar, atualizarPosicao, definirTocando,
  }
}
