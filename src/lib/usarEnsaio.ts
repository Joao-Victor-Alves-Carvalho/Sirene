import { useCallback, useEffect, useEffectEvent, useRef, useState } from 'react'
import type { EventoNota } from './entradaNotas'
import { toleranciaRitmo } from './praticaRitmo'
import { pararSonsGerados, sonsMetronomo, tocarSons, type Som } from './sintese'
import type { EntradaNotas } from './usarEntradaNotas'

interface Opcoes {
  bpm: number
  ultimoPulso: number
  /** O clique continua junto com a pessoa. Sem isso, ele para depois da contagem. */
  acompanhar: boolean
  entrada: EntradaNotas
  aoTerminar: (eventos: readonly EventoNota[], inicio: number) => void
}

const PREPARO = 4

/** Contagem de entrada, escuta dos toques no relógio do áudio e fim do compasso. Serve ao ritmo e à coordenação. */
export function usarEnsaio({ bpm, ultimoPulso, acompanhar, entrada, aoTerminar }: Opcoes) {
  const [fase, definirFase] = useState<'livre' | 'preparar' | 'tocar'>('livre')
  const [aviso, definirAviso] = useState('')
  const ensaio = useRef<{ inicio: number; fim: number; eventos: EventoNota[] }>(undefined)
  const temporizadores = useRef<number[]>([])
  const geracao = useRef(0)
  const { assinar } = entrada
  const pulso = 60_000 / bpm

  useEffect(() => assinar((evento) => {
    const atual = ensaio.current
    if (!atual || evento.tipo !== 'pressionar') return
    if (evento.instante >= atual.inicio - toleranciaRitmo(bpm) && evento.instante <= atual.fim) atual.eventos.push(evento)
  }), [assinar, bpm])

  useEffect(() => () => {
    geracao.current += 1
    for (const temporizador of temporizadores.current) window.clearTimeout(temporizador)
    pararSonsGerados()
  }, [])

  const terminar = useEffectEvent(() => {
    const atual = ensaio.current
    if (!atual) return
    ensaio.current = undefined
    definirFase('livre')
    aoTerminar(atual.eventos, atual.inicio)
  })
  const encerrar = useRef(() => {})
  useEffect(() => { encerrar.current = () => terminar() }, [])

  const ouvir = useCallback(async (sons: readonly Som[]) => {
    definirAviso('')
    try {
      await tocarSons(sons)
    } catch {
      definirAviso('Não deu para tocar o exemplo. Toque novamente para tentar ouvir.')
    }
  }, [])

  async function praticar() {
    const pedido = ++geracao.current
    definirAviso('')
    definirFase('preparar')
    try {
      const som = await tocarSons(sonsMetronomo(bpm, acompanhar ? PREPARO + 1 + Math.floor(ultimoPulso) : PREPARO))
      if (pedido !== geracao.current) return
      const inicio = som.inicioEm + PREPARO * pulso
      const fim = inicio + (ultimoPulso + 0.5) * pulso
      ensaio.current = { inicio, fim, eventos: [] }
      temporizadores.current = [
        window.setTimeout(() => definirFase('tocar'), Math.max(0, inicio - performance.now())),
        window.setTimeout(() => encerrar.current(), Math.max(0, fim - performance.now())),
      ]
    } catch {
      definirFase('livre')
      definirAviso('Não deu para tocar a contagem. Tente iniciar de novo.')
    }
  }

  return { fase, aviso, ouvir, praticar }
}
