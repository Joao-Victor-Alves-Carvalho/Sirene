import { useEffect, useRef, useState } from 'react'
import { nomeNotaMidi } from '../lib/entradaNotas'
import { medirAfinacao } from '../lib/pitch'
import { usarMicrofonePitch } from '../lib/usarMicrofonePitch'

const numero = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })
const desvio = new Intl.NumberFormat('pt-BR', { signDisplay: 'exceptZero', maximumFractionDigits: 0 })

export function Voz() {
  const [frequencia, definirFrequencia] = useState<number>()
  const foco = useRef<HTMLHeadingElement>(null)
  const microfone = usarMicrofonePitch(definirFrequencia, true)
  const leitura = frequencia === undefined ? undefined : medirAfinacao(frequencia)

  useEffect(() => foco.current?.focus(), [])

  function desligar() {
    microfone.desligar()
    definirFrequencia(undefined)
  }

  return (
    <>
      <h1 ref={foco} tabIndex={-1}>Voz <small className="beta">beta</small></h1>
      <section className="painel" aria-labelledby="titulo-afinador">
        <h2 id="titulo-afinador">Afinador</h2>
        <p>O Sirène pede acesso ao microfone para medir uma nota por vez. O som é analisado no aparelho. Ao entrar em Voz, o Acervo pausa para você poder cantar ou tocar em silêncio ao redor.</p>
        <p>Aqueça a voz e cante sem forçar. Pare se sentir dor ou rouquidão. Esta prática não substitui um professor de canto.</p>
        <div className="acoes">
          {microfone.situacao === 'ouvindo' || microfone.situacao === 'pedindo'
            ? <button type="button" onClick={desligar}>Desligar microfone</button>
            : <button type="button" className="acao-principal" onClick={() => void microfone.ligar()}>Ativar microfone</button>}
        </div>
        {microfone.situacao === 'pedindo' && <p role="status">Aguardando permissão do microfone.</p>}
        {microfone.situacao === 'falhou' && <p role="status">O microfone ficou indisponível. Confira a permissão do navegador e tente de novo.</p>}
        {microfone.situacao === 'ouvindo' && (
          <div className="afinador">
            <p role="status">Microfone ligado. Cante ou toque uma nota confortável.</p>
            <dl className="afinador-leitura">
              <div><dt>Nota</dt><dd>{leitura ? nomeNotaMidi(leitura.nota) : '—'}</dd></div>
              <div><dt>Frequência</dt><dd>{leitura ? `${numero.format(leitura.frequencia)} Hz` : '—'}</dd></div>
              <div><dt>Desvio</dt><dd>{leitura ? `${desvio.format(leitura.cents)} cents` : '—'}</dd></div>
            </dl>
            {leitura
              ? <>
                <meter aria-label="Desvio da afinação em cents" min={-50} max={50} low={-8} high={8} optimum={0} value={leitura.cents} />
                <p>{Math.abs(leitura.cents) <= 8 ? 'Perto do centro da nota.' : leitura.cents < 0 ? 'Um pouco abaixo da nota.' : 'Um pouco acima da nota.'}</p>
              </>
              : <p>À espera de uma nota clara.</p>}
          </div>
        )}
      </section>
    </>
  )
}
