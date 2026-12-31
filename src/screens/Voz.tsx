import { useEffect, useRef, useState } from 'react'
import type { Tentativa } from '../lib/aprendizado'
import type { ExtensaoVocal } from '../lib/exerciciosVoz'
import { Cantar } from './Cantar'
import { Eco } from './Eco'
import { DescobrirExtensao, SustentarNota } from './PraticasVoz'
import { TrilhaVoz } from './TrilhaVoz'
import { nomeNotaMidi } from '../lib/entradaNotas'
import { medirAfinacao } from '../lib/pitch'
import { usarMicrofonePitch } from '../lib/usarMicrofonePitch'

const numero = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })
const desvio = new Intl.NumberFormat('pt-BR', { signDisplay: 'exceptZero', maximumFractionDigits: 0 })

function Afinador() {
  const [frequencia, definirFrequencia] = useState<number>()
  const microfone = usarMicrofonePitch(definirFrequencia, true)
  const leitura = frequencia === undefined ? undefined : medirAfinacao(frequencia)

  function desligar() {
    microfone.desligar()
    definirFrequencia(undefined)
  }

  return (
      <section className="painel" aria-labelledby="titulo-afinador">
        <h2 id="titulo-afinador">Afinador</h2>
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
  )
}

interface VozProps {
  ferramentaInicial?: string
  afinadorAtivo: boolean
  sustentacaoAtiva: boolean
  extensaoAtiva: boolean
  trilhaAtiva: boolean
  cantarAtivo: boolean
  ecoAtivo: boolean
  importarAtivo: boolean
  tentativas: readonly Tentativa[]
  extensao?: ExtensaoVocal
  registrar: (tentativa: Tentativa) => void
  salvarExtensao: (extensao: ExtensaoVocal) => void
}

export function Voz({ ferramentaInicial, afinadorAtivo, sustentacaoAtiva, extensaoAtiva, trilhaAtiva, cantarAtivo, ecoAtivo, importarAtivo, tentativas, extensao, registrar, salvarExtensao }: VozProps) {
  const foco = useRef<HTMLHeadingElement>(null)
  const [escolhida, definirEscolhida] = useState(ferramentaInicial ?? 'cantar')
  const ferramentas = [
    { id: 'cantar', nome: 'Cantar', ativa: cantarAtivo },
    { id: 'eco', nome: 'Eco', ativa: ecoAtivo },
    { id: 'afinador', nome: 'Afinador', ativa: afinadorAtivo },
    { id: 'sustentar', nome: 'Sustente a nota', ativa: sustentacaoAtiva },
    { id: 'extensao', nome: 'Extensão vocal', ativa: extensaoAtiva },
    { id: 'trilha', nome: 'Aquecimento e cuidados', ativa: trilhaAtiva },
  ].filter(({ ativa }) => ativa)
  const atual = ferramentas.find(({ id }) => id === escolhida)?.id ?? ferramentas[0]?.id

  useEffect(() => foco.current?.focus(), [])

  return (
    <>
      <h1 ref={foco} tabIndex={-1}>Voz <small className="beta">beta</small></h1>
      <div className="painel">
        <p>Só a trilha de aquecimento dispensa o microfone. As outras ferramentas pedem acesso ao microfone para ouvir uma nota por vez. O som é analisado no aparelho e nada é gravado. Ao entrar em Voz, o Acervo pausa.</p>
        <p>Aqueça a voz e cante sem forçar. Pare se sentir dor ou rouquidão. Esta prática não substitui um professor de canto.</p>
        {ferramentas.length > 1 && <div className="acoes" role="group" aria-label="Ferramentas de Voz">
          {ferramentas.map(({ id, nome }) => (
            <button key={id} type="button" aria-pressed={atual === id} onClick={() => definirEscolhida(id)}>{nome}</button>
          ))}
        </div>}
      </div>
      {atual === 'cantar' && <Cantar extensao={extensao} importarAtivo={importarAtivo} tentativas={tentativas} registrar={registrar}
        medirExtensao={extensaoAtiva ? () => definirEscolhida('extensao') : undefined} />}
      {atual === 'eco' && <Eco extensao={extensao} tentativas={tentativas} registrar={registrar}
        medirExtensao={extensaoAtiva ? () => definirEscolhida('extensao') : undefined} />}
      {atual === 'afinador' && <Afinador />}
      {atual === 'sustentar' && <SustentarNota extensao={extensao} registrar={registrar} />}
      {atual === 'trilha' && <TrilhaVoz extensao={extensao} abrirAfinador={afinadorAtivo ? () => definirEscolhida('afinador') : undefined} />}
      {atual === 'extensao' && <DescobrirExtensao extensao={extensao} salvar={salvarExtensao} />}
    </>
  )
}
