import { useState } from 'react'
import { formatarTempo } from '../lib/audio'
import { VELOCIDADES, type Trecho } from '../lib/loop'

interface Propriedades {
  trecho?: Trecho
  velocidade: number
  disponivel: boolean
  marcarA: () => boolean
  marcarB: () => boolean
  limpar: () => void
  definirVelocidade: (velocidade: number) => void
}

const numero = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 })

function formatarMarca(tempo?: number): string {
  if (tempo === undefined) return '—'
  const decimos = Math.floor(tempo * 10)
  return `${formatarTempo(decimos / 10)},${decimos % 10}`
}

export function FerramentasAcervo({
  trecho, velocidade, disponivel, marcarA, marcarB, limpar, definirVelocidade,
}: Propriedades) {
  const [aviso, definirAviso] = useState('')

  return (
    <section className="painel" aria-labelledby="ferramentas-titulo">
      <h2 id="ferramentas-titulo">Ferramentas de estudo <small className="beta">beta</small></h2>
      <label className="campo">
        Velocidade
        <select value={velocidade} onChange={(evento) => definirVelocidade(Number(evento.currentTarget.value))}>
          {VELOCIDADES.map((valor) => (
            <option key={valor} value={valor}>{numero.format(valor)}×{valor === 1 ? ' · Normal' : ''}</option>
          ))}
        </select>
      </label>
      <h3>Loop A–B</h3>
      <p>Use a barra da faixa para marcar o início (A) e o fim (B) do trecho que quer repetir.</p>
      <div className="marcas-loop" role="status">
        <span>A <strong>{formatarMarca(trecho?.inicio)}</strong></span>
        <span>B <strong>{formatarMarca(trecho?.fim)}</strong></span>
        {trecho?.fim !== undefined && <span>Repetindo trecho</span>}
      </div>
      <div className="acoes">
        <button type="button" disabled={!disponivel} onClick={() => {
          definirAviso(marcarA() ? '' : 'Escolha um início com pelo menos meio segundo até o fim da faixa.')
        }}>Marcar A</button>
        <button type="button" disabled={!disponivel || !trecho} onClick={() => {
          definirAviso(marcarB() ? '' : 'Escolha um fim pelo menos meio segundo depois de A.')
        }}>Marcar B</button>
        <button type="button" disabled={!trecho} onClick={() => {
          limpar()
          definirAviso('')
        }}>Limpar loop</button>
      </div>
      {aviso && <p role="status">{aviso}</p>}
    </section>
  )
}
