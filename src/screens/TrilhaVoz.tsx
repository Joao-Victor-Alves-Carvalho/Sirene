import { useEffect, useRef, useState } from 'react'
import { trilhaVoz, type AquecimentoVocal } from '../content/trilhaVoz'
import { notasDeAquecimento, type ExtensaoVocal } from '../lib/exerciciosVoz'
import { somNota, tocarSons, type SomAgendado } from '../lib/sintese'

export function TrilhaVoz({ extensao, abrirAfinador }: { extensao?: ExtensaoVocal; abrirAfinador?: () => void }) {
  const [aviso, definirAviso] = useState('')
  const som = useRef<SomAgendado>(undefined)
  const pedido = useRef(0)

  useEffect(() => () => {
    pedido.current += 1
    som.current?.parar()
  }, [])

  async function ouvir(exercicio: AquecimentoVocal) {
    definirAviso('')
    const atual = ++pedido.current
    const notas = notasDeAquecimento(exercicio, extensao)
    try {
      const referencia = await tocarSons(notas.map((nota, i) => somNota(nota, i * .68, .54)))
      if (atual !== pedido.current) referencia.parar()
      else som.current = referencia
    } catch {
      if (atual === pedido.current) definirAviso('Não consegui tocar a referência. Tente de novo quando quiser.')
    }
  }

  return (
    <section className="painel">
      <h2>Trilha de Voz</h2>
      <p>Comece pela respiração e explore um exercício de cada vez. Faça pausas entre eles.</p>
      {trilhaVoz.map(({ id, titulo, texto, exercicio }) => (
        <details className="guia-voz" key={id}>
          <summary>{titulo}</summary>
          <p>{texto}</p>
          {exercicio && <button type="button" onClick={() => void ouvir(exercicio)}>Ouvir a referência</button>}
          {id === 'afinacao' && abrirAfinador && <button type="button" onClick={abrirAfinador}>Abrir o afinador</button>}
        </details>
      ))}
      <p role="status">{aviso}</p>
    </section>
  )
}
