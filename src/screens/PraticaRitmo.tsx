import { useEffect, useRef, useState } from 'react'
import type { PraticaRitmo as ModeloRitmo } from '../content/modelo'
import { medirRitmo, type EventoNota } from '../lib/entradaNotas'
import { ritmoConfere, toleranciaRitmo } from '../lib/praticaRitmo'
import { pararSonsGerados, sonsMetronomo, somNota, tocarSons } from '../lib/sintese'
import type { EntradaNotas } from '../lib/usarEntradaNotas'

type Fonte = EventoNota['fonte']

interface Propriedades {
  pratica: ModeloRitmo
  entrada: EntradaNotas
  verificar: (correto: boolean, fonte: Fonte) => void
}

export function PraticaRitmo({ pratica, entrada, verificar }: Propriedades) {
  const [fase, definirFase] = useState<'livre' | 'preparar' | 'tocar'>('livre')
  const [aviso, definirAviso] = useState('')
  const ensaio = useRef<{ inicio: number; fim: number; eventos: EventoNota[] }>(undefined)
  const temporizadores = useRef<number[]>([])
  const geracao = useRef(0)
  const { assinar, tocarNaTela } = entrada
  const pulso = 60_000 / pratica.bpm
  const ultimoPulso = pratica.pulso.at(-1) ?? 0

  useEffect(() => assinar((evento) => {
    const atual = ensaio.current
    if (!atual || evento.tipo !== 'pressionar') return
    if (evento.instante >= atual.inicio - toleranciaRitmo(pratica.bpm) && evento.instante <= atual.fim) {
      atual.eventos.push(evento)
    }
  }), [assinar, pratica.bpm])

  useEffect(() => () => {
    geracao.current += 1
    for (const temporizador of temporizadores.current) window.clearTimeout(temporizador)
    pararSonsGerados()
  }, [])

  async function ouvirPadrao() {
    definirAviso('')
    try {
      await tocarSons(pratica.pulso.map((batida) => somNota(67, batida * pulso / 1000, 0.14)))
    } catch {
      definirAviso('Não deu para tocar o exemplo. Toque novamente para tentar ouvir.')
    }
  }

  async function praticar() {
    const pedido = ++geracao.current
    definirAviso('')
    definirFase('preparar')

    try {
      const batidas = pratica.acompanhar ? 5 + Math.floor(ultimoPulso) : 4
      const som = await tocarSons(sonsMetronomo(pratica.bpm, batidas))
      if (pedido !== geracao.current) return
      const inicio = som.inicioEm + 4 * pulso
      const fim = inicio + (ultimoPulso + 0.5) * pulso
      ensaio.current = { inicio, fim, eventos: [] }
      temporizadores.current = [
        window.setTimeout(() => definirFase('tocar'), Math.max(0, inicio - performance.now())),
        window.setTimeout(() => {
          const atual = ensaio.current
          if (!atual) return

          ensaio.current = undefined
          definirFase('livre')
          const fonte = atual.eventos.some((evento) => evento.fonte === 'midi') ? 'midi' : 'tela'
          verificar(ritmoConfere(medirRitmo(atual.eventos, inicio), pratica.pulso, pratica.bpm), fonte)
        }, Math.max(0, fim - performance.now())),
      ]
    } catch {
      definirFase('livre')
      definirAviso('Não deu para tocar a contagem. Tente iniciar de novo.')
    }
  }

  function marcarPulso() {
    tocarNaTela(60, 'pressionar', 'pulso')
    tocarNaTela(60, 'soltar', 'pulso')
  }

  return (
    <>
      <div className="acoes">
        <button type="button" disabled={fase !== 'livre'} onClick={() => void ouvirPadrao()}>Ouvir o padrão</button>
        <button type="button" disabled={fase !== 'livre'} onClick={() => void praticar()}>Iniciar tentativa</button>
      </div>
      <p role="status">
        {fase === 'preparar' ? 'Escute as quatro batidas de preparação.'
          : fase === 'tocar' ? 'Sua vez.' : 'Toque na tela ou pressione uma tecla MIDI para marcar cada batida.'}
      </p>
      <button type="button" className="toque-ritmo" disabled={fase === 'livre'}
        onPointerDown={(evento) => { if (evento.button === 0) marcarPulso() }}
        onClick={(evento) => { if (evento.detail === 0) marcarPulso() }}>Marcar batida</button>
      {aviso && <p role="status">{aviso}</p>}
    </>
  )
}
