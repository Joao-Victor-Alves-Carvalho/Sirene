import { useState } from 'react'
import { comoFoi, type Peca, type RegistroPratica } from '../../lib/repertorioPessoal'

const data = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit', year: '2-digit' })

export function HistoricoPratica({ registros, peca, remover }: { registros: readonly RegistroPratica[]; peca?: Peca; remover: (id: string) => void }) {
  const [confirmar, definirConfirmar] = useState<string>()
  const [todos, definirTodos] = useState(false)
  return (
    <>
      <ul className="historico-pratica">
        {(todos ? registros : registros.slice(0, 8)).map(({ id, em, atividade, trechoId, bpm, como, nota }) => <li key={id}>
          <div>
            <time dateTime={new Date(em).toISOString()}>{data.format(em)}</time>
            <strong>{peca ? peca.trechos.find((trecho) => trecho.id === trechoId)?.nome ?? 'Música inteira' : atividade}</strong>
            <span>{[bpm && `${bpm} bpm`, comoFoi.find((item) => item.id === como)!.nome].filter(Boolean).join(' · ')}</span>
            {nota && <p>{nota}</p>}
          </div>
          {confirmar === id
            ? <div className="acoes"><button type="button" onClick={() => remover(id)}>Confirmar</button><button type="button" onClick={() => definirConfirmar(undefined)}>Cancelar</button></div>
            : <button type="button" aria-label={`Apagar a anotação de ${data.format(em)}`} onClick={() => definirConfirmar(id)}>Apagar</button>}
        </li>)}
      </ul>
      {registros.length > 8 && !todos && <button type="button" onClick={() => definirTodos(true)}>Mostrar as {registros.length} anotações</button>}
    </>
  )
}
