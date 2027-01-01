import { useCallback, useEffect, useRef, useState } from 'react'
import { haSomGerado, pararSonsGerados, tocarNota } from '../../lib/sintese'
import { usarMicrofonePitch } from '../../lib/usarMicrofonePitch'
import { cordasSoltas, lerCorda, nomesCordas, type LeituraDaCorda } from '../../lib/violao'

const AFINADA = 5
/** A corda some antes de dar tempo de ler. A última medida fica na tela por um instante. */
const PERMANENCIA = 1500

export function AfinadorViolao() {
  const [escolhida, definirEscolhida] = useState<number>()
  const [leitura, definirLeitura] = useState<LeituraDaCorda>()
  const [aviso, definirAviso] = useState('')
  const recentes = useRef<{ corda: number; cents: number[] }>(undefined)
  const apagar = useRef(0)

  const receber = useCallback((frequencia: number | undefined) => {
    const lida = frequencia === undefined || haSomGerado() ? undefined : lerCorda(frequencia, escolhida)
    if (!lida) return
    if (recentes.current?.corda !== lida.corda) recentes.current = { corda: lida.corda, cents: [] }
    // A mediana segura o ponteiro quando um harmônico engana a leitura.
    const cents = recentes.current.cents = [...recentes.current.cents.slice(-6), lida.cents]
    if (cents.length < 3) return
    definirLeitura({ corda: lida.corda, cents: [...cents].sort((a, b) => a - b)[Math.floor(cents.length / 2)] })
    window.clearTimeout(apagar.current)
    apagar.current = window.setTimeout(() => {
      recentes.current = undefined
      definirLeitura(undefined)
    }, PERMANENCIA)
  }, [escolhida])
  const microfone = usarMicrofonePitch(receber, true)

  useEffect(() => () => {
    window.clearTimeout(apagar.current)
    pararSonsGerados()
  }, [])

  const ouvindo = microfone.situacao === 'ouvindo'
  const afinada = leitura && Math.abs(leitura.cents) <= AFINADA
  return (
    <section className="painel" aria-labelledby="titulo-afinar">
      <h2 id="titulo-afinar">Afinar violão</h2>
      <p>Toque uma corda solta por vez, com o violão perto do aparelho. O som é analisado aqui mesmo e nada é gravado.</p>
      <button type="button" className={ouvindo ? undefined : 'acao-principal'} disabled={microfone.situacao === 'pedindo'}
        onClick={() => { if (ouvindo) microfone.desligar(); else void microfone.ligar() }}>{ouvindo ? 'Desligar microfone' : 'Ativar microfone'}</button>
      {microfone.situacao === 'falhou' && <p role="status">O microfone não ficou disponível. Você ainda pode afinar comparando com o som de cada corda.</p>}
      {ouvindo && <div className="afinador">
        <p className="leitura-corda"><strong>{leitura ? nomesCordas[leitura.corda] : 'À espera de uma corda'}</strong></p>
        <meter aria-label="Desvio da afinação em cents" min={-50} max={50} low={-AFINADA} high={AFINADA} optimum={0} value={Math.max(-50, Math.min(50, leitura?.cents ?? 0))} />
        <p role="status">{!leitura ? 'Toque a corda e deixe soar.' : afinada ? 'Afinada.' : leitura.cents < 0 ? 'Está grave. Aperte a tarraxa aos poucos.' : 'Está aguda. Solte a tarraxa aos poucos.'}</p>
      </div>}
      <div className="lista-cordas" role="group" aria-label="Cordas">
        {cordasSoltas.map((nota, corda) => <div key={nota}>
          <button type="button" aria-pressed={escolhida === corda} onClick={() => {
            recentes.current = undefined
            definirLeitura(undefined)
            definirEscolhida(escolhida === corda ? undefined : corda)
          }}>{nomesCordas[corda]}</button>
          <button type="button" aria-label={`Ouvir a ${nomesCordas[corda]}`} onClick={() => {
            definirAviso('')
            tocarNota(nota, 'corda').catch(() => definirAviso('Não deu para tocar o som. Toque de novo para tentar ouvir.'))
          }}>Ouvir</button>
        </div>)}
      </div>
      <p>O afinador encontra a corda sozinho. Se ela estiver muito fora, escolha o nome antes de tocar.</p>
      {aviso && <p role="status">{aviso}</p>}
    </section>
  )
}
