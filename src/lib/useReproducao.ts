import { useCallback, useEffect, useRef, useState } from 'react'
import { obterAudio, type Faixa } from './biblioteca'
import { destinoDoLoop, DURACAO_MINIMA_LOOP, marcarFimLoop, type Trecho } from './loop'

export function useReproducao(faixas: Faixa[], ferramentasAtivas: boolean) {
  const elemento = useRef<HTMLAudioElement>(null)
  const fonte = useRef<{ id: string; url: string } | undefined>(undefined)
  const pedido = useRef(0)
  const alvoAtual = useRef<string>(undefined)
  const [id, definirId] = useState<string>()
  const [tocando, definirTocando] = useState(false)
  const [posicao, definirPosicao] = useState(0)
  const [carregando, definirCarregando] = useState(false)
  const [erro, definirErro] = useState('')
  const [velocidade, definirVelocidade] = useState(1)
  const [trecho, definirTrecho] = useState<Trecho>()
  const trechoAtivo = ferramentasAtivas ? trecho : undefined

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

  useEffect(() => {
    const audio = elemento.current
    if (!audio) return

    const taxa = ferramentasAtivas ? velocidade : 1
    audio.preservesPitch = true
    audio.defaultPlaybackRate = taxa
    audio.playbackRate = taxa
    if (!ferramentasAtivas) {
      definirTrecho(undefined)
      definirVelocidade(1)
    }
  }, [ferramentasAtivas, velocidade])

  const tocar = useCallback(async (alvo?: string) => {
    const audio = elemento.current
    const faixa = alvo ?? fonte.current?.id
    if (!audio || !faixa) return

    const solicitacao = ++pedido.current
    definirErro('')
    alvoAtual.current = faixa
    definirId(faixa)

    if (fonte.current?.id !== faixa) {
      definirTrecho(undefined)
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
      const destino = destinoDoLoop(trechoAtivo, audio.currentTime)
      if (destino !== undefined) audio.currentTime = destino
    }

    try {
      await audio.play()
    } catch (falha) {
      if (pedido.current !== solicitacao) return
      definirErro(falha instanceof DOMException && falha.name === 'NotAllowedError'
        ? 'Toque em Reproduzir para começar a ouvir.'
        : 'O navegador não conseguiu reproduzir esta faixa.')
    }
  }, [trechoAtivo])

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
    definirTrecho(undefined)
  }

  useEffect(() => {
    if (!navigator.mediaSession || !atual || typeof MediaMetadata !== 'function') return

    const sessao = navigator.mediaSession
    sessao.metadata = new MediaMetadata({
      title: atual.titulo,
      album: 'Acervo do Sirène',
      artwork: [
        { src: new URL('./icones/icone-192.png', document.baseURI).href, sizes: '192x192', type: 'image/png' },
        { src: new URL('./icones/icone-512.png', document.baseURI).href, sizes: '512x512', type: 'image/png' },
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

    const destino = destinoDoLoop(trechoAtivo, audio.currentTime)
    if (destino !== undefined && !audio.paused && !audio.seeking) {
      audio.currentTime = destino
    }

    definirPosicao(audio.currentTime)
    navigator.mediaSession?.setPositionState?.({
      duration: audio.duration,
      position: Math.min(audio.currentTime, audio.duration),
      playbackRate: audio.playbackRate,
    })
  }

  function marcarA() {
    const audio = elemento.current
    if (!audio || !Number.isFinite(audio.duration) || audio.duration - audio.currentTime < DURACAO_MINIMA_LOOP) return false

    definirTrecho({ inicio: audio.currentTime })
    return true
  }

  function marcarB() {
    const audio = elemento.current
    if (!audio || !trechoAtivo || !Number.isFinite(audio.duration)) return false

    const repeticao = marcarFimLoop(trechoAtivo, audio.currentTime, audio.duration)
    if (!repeticao) return false

    definirTrecho(repeticao)
    buscar(repeticao.inicio)
    return true
  }

  function aoTerminar() {
    definirTocando(false)
    if (atual && trechoAtivo?.fim !== undefined) void tocar(atual.id)
    else if (proxima) void tocar(proxima.id)
  }

  return {
    trecho: trechoAtivo, velocidade, definirVelocidade, marcarA, marcarB,
    limparLoop: () => definirTrecho(undefined), aoTerminar,
    elemento, atual, anterior, proxima, carregando, posicao, tocando, erro,
    tocar, pausar, buscar, liberar, atualizarPosicao, definirTocando,
  }
}
