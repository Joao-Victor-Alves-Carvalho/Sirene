import { useEffect, useRef, useState } from 'react'
import {
  anotarPratica, estadosPeca, evolucaoDaPeca, guardarPeca, instrumentos, removerDoRepertorio, type EstadoPeca, type RepertorioPessoal,
} from '../lib/repertorioPessoal'
import type { LugarDePratica } from './Pratica'
import { AnotarPratica } from './repertorio/AnotarPratica'
import { FichaPeca } from './repertorio/FichaPeca'
import { FormularioPeca } from './repertorio/FormularioPeca'
import { HistoricoPratica } from './repertorio/HistoricoPratica'

export function Repertorio({ destino, repertorio, praticaAtiva, materiais, mudar }: {
  destino?: string
  repertorio: RepertorioPessoal
  praticaAtiva: boolean
  materiais: readonly LugarDePratica[]
  mudar: (alterar: (atual: RepertorioPessoal) => RepertorioPessoal) => void
}) {
  const [filtro, definirFiltro] = useState<EstadoPeca | 'todas'>('todas')
  const foco = useRef<HTMLHeadingElement>(null)
  useEffect(() => foco.current?.focus(), [destino])
  const peca = repertorio.pecas.find(({ id }) => id === destino)

  if (destino === 'nova') return (
    <>
      <h1 ref={foco} tabIndex={-1}>Nova ficha <small className="beta">beta</small></h1>
      <FormularioPeca cancelar={() => window.location.replace('#repertorio')} salvar={(nova) => {
        mudar((atual) => guardarPeca(atual, nova, Date.now()))
        window.location.replace(`#repertorio/${nova.id}`)
      }} />
    </>
  )
  if (peca) return <FichaPeca key={peca.id} peca={peca} repertorio={repertorio} praticaAtiva={praticaAtiva}
    guardar={(nova) => mudar((atual) => guardarPeca(atual, nova, Date.now()))}
    anotar={(registro) => mudar((atual) => anotarPratica(atual, registro))}
    remover={(id) => mudar((atual) => removerDoRepertorio(atual, id, Date.now()))} />

  const usados = estadosPeca.filter(({ id }) => repertorio.pecas.some(({ estado }) => estado === id))
  const visiveis = repertorio.pecas.filter(({ estado }) => filtro === 'todas' || !usados.some(({ id }) => id === filtro) || estado === filtro)
    .map((item) => ({ ...item, evolucao: evolucaoDaPeca(repertorio, item.id) }))
    .sort((a, b) => (b.evolucao.ultimaPratica ?? b.criadaEm) - (a.evolucao.ultimaPratica ?? a.criadaEm))
  const livres = repertorio.registros.filter(({ pecaId }) => !pecaId).reverse()
  return (
    <>
      <h1 ref={foco} tabIndex={-1}>Repertório <small className="beta">beta</small></h1>
      <section className="painel" aria-labelledby="titulo-pecas">
        <h2 id="titulo-pecas">Minhas músicas</h2>
        {repertorio.pecas.length === 0 && <p>Uma ficha guarda as partes, o andamento e o que ainda está difícil em uma música. Comece por uma composição sua.</p>}
        <a className="acao acao-principal" href="#repertorio/nova">Nova ficha</a>
        {usados.length > 1 && <div className="escolha-segmentada" role="group" aria-label="Mostrar">
          <button type="button" aria-pressed={filtro === 'todas'} onClick={() => definirFiltro('todas')}>Todas</button>
          {usados.map(({ id, nome }) => <button key={id} type="button" aria-pressed={filtro === id} onClick={() => definirFiltro(id)}>{nome}</button>)}
        </div>}
        {visiveis.length > 0 && <ul className="lista-pecas">
          {visiveis.map(({ id, titulo, instrumento, estado, andamentoAlvo, evolucao: { atual } }) => <li key={id}>
            <a href={`#repertorio/${id}`}>
              <strong>{titulo}</strong>
              <small>{[
                instrumentos.find((item) => item.id === instrumento)!.nome, estadosPeca.find((item) => item.id === estado)!.nome,
                atual && andamentoAlvo ? `${atual} de ${andamentoAlvo} bpm` : atual ? `${atual} bpm` : '',
              ].filter(Boolean).join(' · ')}</small>
            </a>
          </li>)}
        </ul>}
      </section>
      {materiais.length > 0 && <section className="painel" aria-labelledby="titulo-materiais">
        <h2 id="titulo-materiais">Meu material</h2>
        <ul className="lugares">{materiais.map(({ destino, nome, resumo }) => <li key={destino}><a href={destino}><strong>{nome}</strong><small>{resumo}</small></a></li>)}</ul>
      </section>}
      <section className="painel" aria-labelledby="titulo-livre">
        <h2 id="titulo-livre">Prática livre</h2>
        <details>
          <summary>Anotar uma prática sem música</summary>
          <AnotarPratica anotar={(registro) => mudar((atual) => anotarPratica(atual, registro))} />
        </details>
        {livres.length > 0 && <HistoricoPratica registros={livres} remover={(id) => mudar((atual) => removerDoRepertorio(atual, id, Date.now()))} />}
      </section>
    </>
  )
}
