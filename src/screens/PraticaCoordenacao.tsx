import { useEffect, useEffectEvent } from 'react'
import type { PraticaCoordenacao as ModeloCoordenacao } from '../content/modelo'
import { medirRitmo, type EventoNota } from '../lib/entradaNotas'
import { analisarRitmo, descreverRitmo } from '../lib/praticaRitmo'
import { somNota } from '../lib/sintese'
import { usarEnsaio } from '../lib/usarEnsaio'
import type { EntradaNotas } from '../lib/usarEntradaNotas'
import { GradeRitmo } from './GradeRitmo'
import { descreverPadrao } from './PraticaRitmo'

/** No teclado MIDI, as notas abaixo do dó 4 são da esquerda. */
const DIVISA = 60
const maos = { esquerda: 48, direita: 72 } as const
const atalhos: Record<string, keyof typeof maos> = { f: 'esquerda', j: 'direita' }

export function partesDoPadrao(ataques: readonly number[]) {
  return [1, 2, 3, 4, 6, 12].find((partes) => ataques.every((ataque) => Math.abs(ataque * partes - Math.round(ataque * partes)) < 0.01)) ?? 4
}

export function PraticaCoordenacao({ pratica, entrada, verificar }: {
  pratica: ModeloCoordenacao
  entrada: EntradaNotas
  verificar: (correto: boolean, fonte: EventoNota['fonte'], retorno?: string) => void
}) {
  const { bpm, direita, esquerda } = pratica
  const pulso = 60 / bpm
  const todos = [...direita, ...esquerda]
  const { fase, aviso, ouvir, praticar } = usarEnsaio({
    bpm, ultimoPulso: Math.max(3, ...todos), acompanhar: true, entrada,
    aoTerminar: (eventos, inicio) => {
      const ler = (pulsos: readonly number[], daMao: (nota: number) => boolean) =>
        analisarRitmo(medirRitmo(eventos.filter(({ nota }) => daMao(nota)), inicio), pulsos, bpm)
      const e = ler(esquerda, (nota) => nota < DIVISA)
      const d = ler(direita, (nota) => nota >= DIVISA)
      verificar(e.confere && d.confere, eventos.some(({ fonte }) => fonte === 'midi') ? 'midi' : 'tela',
        `Esquerda: ${descreverRitmo(e)} Direita: ${descreverRitmo(d)}`)
    },
  })

  function marcar(mao: keyof typeof maos) {
    entrada.tocarNaTela(maos[mao], 'pressionar', `mao-${mao}`)
    entrada.tocarNaTela(maos[mao], 'soltar', `mao-${mao}`)
  }

  const tecla = useEffectEvent((evento: KeyboardEvent) => {
    const mao = atalhos[evento.key.toLowerCase()]
    if (mao && !evento.repeat && !evento.ctrlKey && !evento.metaKey && fase !== 'livre') marcar(mao)
  })
  useEffect(() => {
    const ouvirTecla = (evento: KeyboardEvent) => tecla(evento)
    window.addEventListener('keydown', ouvirTecla)
    return () => window.removeEventListener('keydown', ouvirTecla)
  }, [])

  const botao = (mao: keyof typeof maos, nome: string) => (
    <button type="button" className={`toque-ritmo toque-${mao}`} disabled={fase === 'livre'}
      onPointerDown={(evento) => { if (evento.button === 0) marcar(mao) }}
      onClick={(evento) => { if (evento.detail === 0) marcar(mao) }}>{nome}</button>
  )

  return (
    <>
      <GradeRitmo partes={partesDoPadrao(todos)} vozes={[{ nome: 'Dir.', ataques: direita }, { nome: 'Esq.', ataques: esquerda }]}
        rotulo={`Direita nos pulsos ${descreverPadrao(direita)}. Esquerda nos pulsos ${descreverPadrao(esquerda)}.`} />
      <div className="acoes">
        <button type="button" disabled={fase !== 'livre'} onClick={() => void ouvir([
          ...esquerda.map((batida) => somNota(48, batida * pulso, 0.2)), ...direita.map((batida) => somNota(67, batida * pulso, 0.14)),
        ])}>Ouvir o padrão</button>
        <button type="button" disabled={fase !== 'livre'} onClick={() => void praticar()}>Iniciar tentativa</button>
      </div>
      <p role="status">
        {fase === 'preparar' ? 'Escute as quatro batidas de preparação.' : fase === 'tocar' ? 'Sua vez, com as duas mãos.'
          : 'Use os dois botões, as teclas F e J ou um teclado MIDI, com a esquerda abaixo do dó 4.'}
      </p>
      <div className="toques-maos">{botao('esquerda', 'Esquerda')}{botao('direita', 'Direita')}</div>
      {aviso && <p role="status">{aviso}</p>}
    </>
  )
}
