import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { obterAudio, salvarDetalhesFaixa, type Faixa } from './biblioteca'
import { alternarRepeticao, embaralharFila, inserirAseguir, organizarFila, vizinhasNaFila, type Repeticao } from './filaReproducao'
import { caminhoCapaSirene, lerDetalhesAudio } from './metadadosAudio'
import { destinoDoLoop, DURACAO_MINIMA_LOOP, marcarFimLoop, type Trecho } from './loop'

export function useReproducao(
  faixas: Faixa[], ferramentasAtivas: boolean, reprodutorNovo: boolean,
  receberDetalhes: (faixa: Faixa) => void,
) {
  const elemento = useRef<HTMLAudioElement>(null)
  const fonte = useRef<{ id: string; url: string } | undefined>(undefined)
  const pedido = useRef(0)
  const prontos = useRef(new Map<string, Blob>())
  const detalhesPendentes = useRef(new Set<string>())
  const [ordem, definirOrdem] = useState<string[]>([])
  const [aleatorioAtivo, definirAleatorio] = useState(false)
  const [repeticaoEscolhida, definirRepeticao] = useState<Repeticao>('desligada')
  const [capa, definirCapa] = useState<{ arquivo: Blob; url: string }>()
  const alvoAtual = useRef<string>(undefined)
  const [id, definirId] = useState<string>()
  const [tocando, definirTocando] = useState(false)
  const [posicao, definirPosicao] = useState(0)
  const [carregando, definirCarregando] = useState(false)
  const [erro, definirErro] = useState('')
  const [velocidade, definirVelocidade] = useState(1)
  const [trecho, definirTrecho] = useState<Trecho>()
  const trechoAtivo = ferramentasAtivas ? trecho : undefined

  const aleatorio = reprodutorNovo && aleatorioAtivo
  const repeticao = reprodutorNovo ? repeticaoEscolhida : 'desligada'
  const porId = useMemo(() => new Map(faixas.map((faixa) => [faixa.id, faixa])), [faixas])
  const ordenados = useMemo(() => organizarFila([...porId.keys()], reprodutorNovo ? ordem : []), [porId, ordem, reprodutorNovo])
  const { indice, anterior, proxima } = vizinhasNaFila(ordenados, id, repeticao)
  const agora = id ? porId.get(id) : undefined
  const primeira = ordenados[0]
  const fila = useMemo(() => {
    const seguintes = ordenados.slice(indice + 1)
    if (repeticao === 'fila' && indice >= 0) seguintes.push(...ordenados.slice(0, indice))
    return seguintes.flatMap((alvo) => {
      const faixa = porId.get(alvo)
      return faixa ? [faixa] : []
    })
  }, [ordenados, indice, repeticao, porId])
  const capaAtual = agora?.capa && capa?.arquivo === agora.capa ? capa.url : caminhoCapaSirene
  const loopNativo = repeticao === 'faixa' && trechoAtivo?.fim === undefined

  function alternarAleatorio() {
    if (!aleatorio) definirOrdem(embaralharFila([...porId.keys()], id))
    else definirOrdem([])
    definirAleatorio(!aleatorio)
  }

  function tocarAseguir(alvo: string) {
    definirOrdem(inserirAseguir(ordenados, alvo, id))
  }

  useEffect(() => {
    // Ter as faixas vizinhas prontas evita esperar pelo IndexedDB ao tocar nos controles do sistema.
    let ativo = true
    const necessarios = new Set([id ?? primeira, anterior, proxima].filter((alvo): alvo is string => Boolean(alvo)))
    for (const alvo of prontos.current.keys()) {
      if (!necessarios.has(alvo)) prontos.current.delete(alvo)
    }
    for (const alvo of necessarios) {
      if (prontos.current.has(alvo)) continue
      void obterAudio(alvo).then((arquivo) => {
        if (ativo && arquivo) prontos.current.set(alvo, arquivo)
      }).catch(() => {})
    }
    return () => { ativo = false }
  }, [id, primeira, anterior, proxima])

  useEffect(() => {
    const arquivo = agora?.capa
    if (!arquivo) {
      definirCapa(undefined)
      return
    }
    const leitor = new FileReader()
    leitor.onload = () => {
      if (typeof leitor.result === 'string') definirCapa({ arquivo, url: leitor.result })
    }
    leitor.readAsDataURL(arquivo)
    return () => {
      leitor.onload = null
      if (leitor.readyState === FileReader.LOADING) leitor.abort()
    }
  }, [agora?.capa])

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
        const arquivo = prontos.current.get(faixa) ?? await obterAudio(faixa)
        if (pedido.current !== solicitacao) return
        if (!arquivo) throw new Error('Áudio indisponível')

        const url = URL.createObjectURL(arquivo)
        audio.src = url
        if (fonte.current) URL.revokeObjectURL(fonte.current.url)
        fonte.current = { id: faixa, url }
        const faixaAtual = porId.get(faixa)
        if (reprodutorNovo && faixaAtual && !faixaAtual.detalhesLidos && !detalhesPendentes.current.has(faixa)) {
          detalhesPendentes.current.add(faixa)
          void lerDetalhesAudio(arquivo)
            .then((detalhes) => salvarDetalhesFaixa(faixa, arquivo instanceof File ? arquivo.name : undefined, detalhes))
            .then((atualizada) => { if (atualizada) receberDetalhes(atualizada) })
            .catch(() => {})
            .finally(() => detalhesPendentes.current.delete(faixa))
        }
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
      if (destino !== undefined || audio.ended) audio.currentTime = destino ?? 0
    }

    try {
      await audio.play()
    } catch (falha) {
      if (pedido.current !== solicitacao) return
      definirErro(falha instanceof DOMException && falha.name === 'NotAllowedError'
        ? 'Toque em Reproduzir para começar a ouvir.'
        : 'O navegador não conseguiu reproduzir esta faixa.')
    }
  }, [trechoAtivo, porId, receberDetalhes, reprodutorNovo])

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

  const voltar = useCallback(() => {
    const audio = elemento.current
    if (!audio) return

    if (reprodutorNovo && id && (audio.currentTime >= 3 || !anterior)) buscar(0)
    else if (anterior) void tocar(anterior)
  }, [anterior, buscar, id, reprodutorNovo, tocar])

  const avancar = useCallback(() => {
    if (proxima) void tocar(proxima)
  }, [proxima, tocar])

  function liberar(idExcluido: string) {
    prontos.current.delete(idExcluido)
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
    if (!navigator.mediaSession || !agora || typeof MediaMetadata !== 'function') return

    const sessao = navigator.mediaSession
    try {
      sessao.metadata = new MediaMetadata({
        title: agora.titulo,
        artist: agora.artista ?? 'Sirène',
        album: agora.album ?? 'Acervo do Sirène',
        artwork: [{ src: new URL(capaAtual, document.baseURI).href }],
      })
    } catch {
      // Alguns navegadores limitam o formato da capa fornecida ao sistema.
      sessao.metadata = new MediaMetadata({
        title: agora.titulo, artist: agora.artista ?? 'Sirène',
        artwork: [{ src: new URL(caminhoCapaSirene, document.baseURI).href }],
      })
    }
    const comandos: [MediaSessionAction, MediaSessionActionHandler | null][] = [
      ['play', () => void tocar(agora.id)],
      ['pause', pausar],
      ['stop', parar],
      ['previoustrack', (reprodutorNovo || anterior) ? voltar : null],
      ['nexttrack', proxima ? avancar : null],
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
  }, [agora, anterior, proxima, avancar, voltar, tocar, pausar, parar, buscar, capaAtual, reprodutorNovo])

  useEffect(() => {
    if (!navigator.mediaSession) return

    if (!agora) navigator.mediaSession.setPositionState?.()
    navigator.mediaSession.playbackState = agora ? (tocando ? 'playing' : 'paused') : 'none'
    return () => { navigator.mediaSession.playbackState = 'none' }
  }, [agora, tocando])

  function atualizarPosicao() {
    const audio = elemento.current
    if (!audio || !Number.isFinite(audio.duration) || audio.duration <= 0) return

    const destino = destinoDoLoop(trechoAtivo, audio.currentTime)
    if (destino !== undefined && !audio.paused && !audio.seeking) {
      audio.currentTime = destino
    }

    definirPosicao(audio.currentTime)
    try {
      navigator.mediaSession?.setPositionState?.({
        duration: audio.duration,
        position: Math.max(0, Math.min(audio.currentTime, audio.duration)),
        playbackRate: audio.playbackRate,
      })
    } catch {
      // O áudio continua mesmo se os controles do sistema não aceitarem a posição.
    }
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
    if (agora && (trechoAtivo?.fim !== undefined || repeticao === 'faixa')) void tocar(agora.id)
    else avancar()
  }

  return {
    trecho: trechoAtivo, velocidade, definirVelocidade, marcarA, marcarB,
    limparLoop: () => definirTrecho(undefined), aoTerminar,
    elemento, atual: agora, primeira, anterior, proxima, carregando, posicao, tocando, erro,
    capaAtual, fila, aleatorio, repeticao, alternarAleatorio, tocarAseguir, loopNativo,
    alternarRepeticao: () => definirRepeticao(alternarRepeticao),
    voltar, avancar,
    tocar, pausar, buscar, liberar, atualizarPosicao, definirTocando,
  }
}
