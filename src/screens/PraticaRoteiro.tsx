import { useState } from 'react'
import type { Atalho } from '../content/modelo'

export function ListaPassos({ passos, legenda, mudar }: { passos: readonly string[]; legenda: string; mudar: (todos: boolean) => void }) {
  const [feitos, definirFeitos] = useState<readonly string[]>([])
  return (
    <fieldset className="lista-escuta">
      <legend>{legenda}</legend>
      {passos.map((passo) => (
        <label className="interruptor" key={passo}>
          <input type="checkbox" checked={feitos.includes(passo)} onChange={(evento) => {
            const novos = evento.currentTarget.checked ? [...feitos, passo] : feitos.filter((item) => item !== passo)
            definirFeitos(novos)
            mudar(novos.length === passos.length)
          }} />
          <span>{passo}</span>
        </label>
      ))}
    </fieldset>
  )
}

/** Atividade no instrumento. Quem avalia é a própria pessoa. */
export function PraticaRoteiro({ passos, atalhos, verificar }: {
  passos: readonly string[]
  atalhos?: readonly Atalho[]
  verificar: (correto: boolean, fonte: 'tela') => void
}) {
  const [completo, definirCompleto] = useState(false)
  return (
    <>
      <p>Faça no seu tempo e volte para marcar. Você pode sair desta tela e a lição continua aqui.</p>
      {atalhos && <div className="acoes">{atalhos.map(({ rotulo, destino }) => <a className="acao" key={destino} href={destino}>{rotulo}</a>)}</div>}
      <ListaPassos passos={passos} legenda="Marque o que já conseguiu" mudar={definirCompleto} />
      <div className="acoes">
        <button type="button" disabled={!completo} onClick={() => verificar(true, 'tela')}>Concluir</button>
        <button type="button" onClick={() => verificar(false, 'tela')}>Quero praticar mais</button>
      </div>
    </>
  )
}
