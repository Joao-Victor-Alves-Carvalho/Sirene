import { useEffect } from 'react'
import { nomeNotaMidi, notasUnicas } from '../lib/entradaNotas'
import { noAndroid } from '../lib/nativo'
import { tocarNota } from '../lib/sintese'
import type { EntradaNotas } from '../lib/usarEntradaNotas'
import { TecladoNotas } from './TecladoNotas'

interface Propriedades {
  entrada: EntradaNotas
  midiAtivo: boolean
}

export function Teclado({ entrada, midiAtivo }: Propriedades) {
  const { assinar, aparelhos, disponivel, situacao } = entrada
  const notas = notasUnicas(entrada.pressionadas).map(nomeNotaMidi)

  useEffect(() => assinar((evento) => {
    if (evento.fonte === 'tela' && evento.tipo === 'pressionar') {
      void tocarNota(evento.nota).catch(() => {
        // As teclas e as indicações visuais continuam disponíveis sem síntese.
      })
    }
  }), [assinar])

  return (
    <section className="painel" aria-labelledby="titulo-teclado">
      <h2 id="titulo-teclado">Teclado {midiAtivo && <small className="beta">beta</small>}</h2>
      {midiAtivo && disponivel && (
        <>
          <p>{noAndroid
            ? 'Ligue o teclado MIDI ao aparelho por USB. A conexão é automática, e as teclas aparecem aqui.'
            : 'Conecte um teclado MIDI por USB e permita o acesso para testar as teclas aqui.'}</p>
          {!noAndroid && situacao !== 'autorizado' && (
            <button type="button" onClick={() => void entrada.conectar()} disabled={situacao === 'pedindo'}>
              {situacao === 'pedindo' ? 'Conectando…' : 'Conectar MIDI'}
            </button>
          )}
          <div role="status">
            {situacao === 'recusado' && <p>O acesso ao MIDI não foi concedido. Você pode tentar novamente ou tocar na tela.</p>}
            {situacao === 'autorizado' && aparelhos.length === 0 && <p>Aguardando um teclado MIDI por USB. O teclado na tela continua disponível.</p>}
            {aparelhos.length > 0 && <p>Detectado: {aparelhos.join(', ')}</p>}
          </div>
        </>
      )}
      {midiAtivo && !disponivel && <p>{noAndroid ? 'Este aparelho não oferece MIDI.' : 'Este navegador não oferece Web MIDI.'} Você pode tocar aqui na tela.</p>}
      <TecladoNotas entrada={entrada} seguirMidi={midiAtivo} />
      <p>Notas pressionadas <strong>{notas.length ? notas.join(', ') : '—'}</strong></p>
    </section>
  )
}
