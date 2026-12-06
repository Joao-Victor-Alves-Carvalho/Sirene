import { useState } from 'react'
import type { PraticaEscuta } from '../content/modelo'

export function EscutaGuiada({
  pratica, verificar,
}: { pratica: PraticaEscuta; verificar: (correto: boolean, fonte: 'tela') => void }) {
  const [percebidos, definirPercebidos] = useState<string[]>([])
  return (
    <>
      <p>Escolha uma música sua no Acervo, deixe tocar e volte a Estudo. Você pode alternar entre as abas durante a escuta.</p>
      <a href="#acervo" className="acao">Abrir o Acervo</a>
      <fieldset className="lista-escuta">
        <legend>Marque o que conseguiu perceber</legend>
        {pratica.passos.map((passo) => (
          <label className="interruptor" key={passo}>
            <input type="checkbox" checked={percebidos.includes(passo)} onChange={(evento) => {
              const marcou = evento.currentTarget.checked
              definirPercebidos((atual) => marcou ? [...atual, passo] : atual.filter((item) => item !== passo))
            }} />
            <span>{passo}</span>
          </label>
        ))}
      </fieldset>
      <div className="acoes">
        <button type="button" disabled={percebidos.length !== pratica.passos.length} onClick={() => verificar(true, 'tela')}>Concluir escuta</button>
        <button type="button" onClick={() => verificar(false, 'tela')}>Quero explorar mais</button>
      </div>
    </>
  )
}
