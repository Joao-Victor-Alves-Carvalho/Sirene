import { useEffect, useState } from 'react'
import type { PraticaAcorde as ModeloAcorde } from '../content/modelo'
import { nomeNotaMidi, notasUnicas, reconhecerAcorde } from '../lib/entradaNotas'
import { tocarNota } from '../lib/sintese'
import type { EntradaNotas } from '../lib/usarEntradaNotas'
import { TecladoNotas } from './TecladoNotas'

interface Propriedades {
  pratica: ModeloAcorde
  entrada: EntradaNotas
  verificar: (correto: boolean, fonte: 'midi' | 'tela') => void
}

function corresponde(notas: readonly number[], pratica: ModeloAcorde): boolean {
  const acorde = reconhecerAcorde(notas)
  return acorde?.fundamental === pratica.resposta[0] % 12 && acorde.qualidade === pratica.qualidade
}

export function PraticaAcorde({ pratica, entrada, verificar }: Propriedades) {
  const [selecionadas, definirSelecionadas] = useState<number[]>([])
  const { assinar } = entrada

  useEffect(() => assinar((evento, pressionadas) => {
    if (evento.tipo !== 'pressionar') return

    if (evento.fonte === 'midi') {
      const notasMidi = notasUnicas(pressionadas.filter(({ fonte }) => fonte === 'midi'))
      if (new Set(notasMidi.map((nota) => nota % 12)).size >= 3) verificar(corresponde(notasMidi, pratica), 'midi')
    } else {
      void tocarNota(evento.nota).catch(() => {})
      definirSelecionadas((atuais) => atuais.includes(evento.nota)
        ? atuais.filter((nota) => nota !== evento.nota)
        : [...atuais, evento.nota])
    }
  }), [assinar, pratica, verificar])

  return (
    <>
      <p>Na tela, selecione as três notas uma de cada vez. Toque novamente para desfazer uma escolha.</p>
      <TecladoNotas entrada={entrada} />
      <p role="status">Selecionadas {selecionadas.length ? selecionadas.map(nomeNotaMidi).join(', ') : '—'}</p>
      <div className="acoes">
        <button type="button" disabled={selecionadas.length !== 3}
          onClick={() => verificar(corresponde(selecionadas, pratica), 'tela')}>Conferir acorde</button>
        <button type="button" disabled={selecionadas.length === 0} onClick={() => definirSelecionadas([])}>Limpar seleção</button>
      </div>
    </>
  )
}
