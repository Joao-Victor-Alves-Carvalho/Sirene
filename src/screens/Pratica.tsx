import { useEffect, useRef } from 'react'
import { ferramentasPratica, lerFerramenta } from '../lib/ferramentasPratica'
import { AfinadorViolao } from './pratica/AfinadorViolao'
import { DicionarioAcordes } from './pratica/DicionarioAcordes'
import { Improviso } from './pratica/Improviso'
import { Metronomo } from './pratica/Metronomo'
import { CoordenacaoLivre, LeituraLivre, OuvidoLivre, RitmoLivre, type PropriedadesGeradas } from './pratica/PraticasGeradas'

export interface LugarDePratica {
  destino: `#${string}`
  nome: string
  resumo: string
}

export function Pratica({ destino, outros, ...propriedades }: PropriedadesGeradas & { destino?: string; outros: readonly LugarDePratica[] }) {
  const foco = useRef<HTMLHeadingElement>(null)
  const aberta = lerFerramenta(destino)
  useEffect(() => foco.current?.focus(), [destino])

  const cartoes = (lugares: readonly LugarDePratica[]) => <ul className="lugares">
    {lugares.map(({ destino, nome, resumo }) => <li key={destino}><a href={destino}><strong>{nome}</strong><small>{resumo}</small></a></li>)}
  </ul>

  if (!aberta) return (
    <>
      <h1 ref={foco} tabIndex={-1}>Prática <small className="beta">beta</small></h1>
      <p>Abra o que quiser, pelo tempo que quiser.</p>
      {outros.length > 0 && <section className="painel"><h2>Tocar e cantar</h2>{cartoes(outros)}</section>}
      {[...new Set(ferramentasPratica.map(({ grupo }) => grupo))].map((grupo) => <section className="painel" key={grupo}>
        <h2>{grupo}</h2>
        {cartoes(ferramentasPratica.filter((item) => item.grupo === grupo).map(({ id, nome, resumo }) => ({ destino: `#pratica/${id}`, nome, resumo })))}
      </section>)}
    </>
  )

  const { id, bpm, compasso } = aberta
  return (
    <>
      <a className="acao voltar-tocar" href="#pratica">Voltar à Prática</a>
      <h1 ref={foco} tabIndex={-1} className="somente-leitor">{ferramentasPratica.find((item) => item.id === id)!.nome}</h1>
      {id === 'metronomo' && <Metronomo key={destino} bpmInicial={bpm} compassoInicial={compasso} />}
      {id === 'ritmo' && <RitmoLivre {...propriedades} />}
      {id === 'coordenacao' && <CoordenacaoLivre {...propriedades} />}
      {id === 'ouvido' && <OuvidoLivre {...propriedades} />}
      {id === 'leitura' && <LeituraLivre {...propriedades} />}
      {id === 'acordes' && <DicionarioAcordes />}
      {id === 'afinador' && <AfinadorViolao />}
      {id === 'improviso' && <Improviso entrada={propriedades.entrada} />}
    </>
  )
}
