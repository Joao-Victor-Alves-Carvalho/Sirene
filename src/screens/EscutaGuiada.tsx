import { useState } from 'react'
import type { PraticaEscuta } from '../content/modelo'
import { ListaPassos } from './PraticaRoteiro'

export function EscutaGuiada({
  pratica, verificar,
}: { pratica: PraticaEscuta; verificar: (correto: boolean, fonte: 'tela') => void }) {
  const [completo, definirCompleto] = useState(false)
  return (
    <>
      <p>Escolha uma música sua no Acervo, deixe tocar e volte a Estudo. Você pode alternar entre as abas durante a escuta.</p>
      <a href="#acervo" className="acao">Abrir o Acervo</a>
      <ListaPassos passos={pratica.passos} legenda="Marque o que conseguiu perceber" mudar={definirCompleto} />
      <div className="acoes">
        <button type="button" disabled={!completo} onClick={() => verificar(true, 'tela')}>Concluir escuta</button>
        <button type="button" onClick={() => verificar(false, 'tela')}>Quero explorar mais</button>
      </div>
    </>
  )
}
