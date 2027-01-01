import { useEffect, useRef, useState, type FormEvent } from 'react'
import {
  estadosPeca, evolucaoDaPeca, instrumentos, type EstadoPeca, type Peca, type RegistroPratica, type RepertorioPessoal, type TrechoPraticar,
} from '../../lib/repertorioPessoal'
import { AnotarPratica } from './AnotarPratica'
import { FormularioPeca } from './FormularioPeca'
import { HistoricoPratica } from './HistoricoPratica'
import { MateriaisDaPeca } from './MateriaisDaPeca'

function NovoTrecho({ adicionar }: { adicionar: (trecho: TrechoPraticar) => void }) {
  const [nome, definirNome] = useState('')
  const [dificuldade, definirDificuldade] = useState('')
  function enviar(evento: FormEvent) {
    evento.preventDefault()
    adicionar({ id: crypto.randomUUID(), nome: nome.trim(), dificuldade: dificuldade.trim(), resolvido: false })
    definirNome('')
    definirDificuldade('')
  }
  return (
    <details>
      <summary>Adicionar uma parte</summary>
      <form className="formulario-peca" onSubmit={enviar}>
        <div className="opcoes-tocar-grade">
          <label className="campo">Nome
            <input type="text" required pattern=".*\S.*" maxLength={120} value={nome} onChange={(e) => definirNome(e.currentTarget.value)} />
          </label>
          <label className="campo">O que está difícil
            <input type="text" maxLength={500} value={dificuldade} onChange={(e) => definirDificuldade(e.currentTarget.value)} />
          </label>
        </div>
        <div><button>Adicionar</button></div>
      </form>
    </details>
  )
}

export function FichaPeca({ peca, repertorio, praticaAtiva, guardar, anotar, remover }: {
  peca: Peca
  repertorio: RepertorioPessoal
  praticaAtiva: boolean
  guardar: (peca: Peca) => void
  anotar: (registro: RegistroPratica) => void
  remover: (id: string) => void
}) {
  const [editando, definirEditando] = useState(false)
  const [confirmar, definirConfirmar] = useState(false)
  const foco = useRef<HTMLHeadingElement>(null)
  useEffect(() => foco.current?.focus(), [editando])

  if (editando) return (
    <>
      <h1 ref={foco} tabIndex={-1}>Editar ficha</h1>
      <FormularioPeca peca={peca} cancelar={() => definirEditando(false)} salvar={(nova) => {
        guardar(nova)
        definirEditando(false)
      }} />
    </>
  )

  const evolucao = evolucaoDaPeca(repertorio, peca.id)
  const { atual, primeiro, registros } = evolucao
  const mudarTrecho = (id: string, mudanca: Partial<TrechoPraticar>) =>
    guardar({ ...peca, trechos: peca.trechos.map((trecho) => trecho.id === id ? { ...trecho, ...mudanca } : trecho) })
  return (
    <>
      <a className="acao voltar-tocar" href="#repertorio">Voltar ao Repertório</a>
      <div>
        <h1 ref={foco} tabIndex={-1}>{peca.titulo}</h1>
        <p className="resumo-peca">{[
          peca.autoria === 'propria' ? 'Composição minha' : 'De outra pessoa',
          instrumentos.find(({ id }) => id === peca.instrumento)!.nome, peca.tom,
        ].filter(Boolean).join(' · ')}</p>
      </div>
      <section className="painel" aria-labelledby="titulo-agora">
        <h2 id="titulo-agora">Agora</h2>
        <dl className="numeros-peca">
          <div><dt>Andamento atual</dt><dd>{atual ? `${atual} bpm` : 'Sem anotação'}</dd></div>
          {primeiro !== undefined && primeiro !== atual && <div><dt>Primeira anotação</dt><dd>{primeiro} bpm</dd></div>}
          {peca.andamentoAlvo && <div><dt>Andamento desejado</dt><dd>{peca.andamentoAlvo} bpm</dd></div>}
        </dl>
        <label className="campo">Estado
          <select value={peca.estado} onChange={(e) => guardar({ ...peca, estado: e.currentTarget.value as EstadoPeca })}>
            {estadosPeca.map(({ id, nome }) => <option key={id} value={id}>{nome}</option>)}
          </select>
        </label>
        {praticaAtiva && <div className="acoes"><a className="acao" href={`#pratica/metronomo-${atual ?? peca.andamentoAlvo ?? 72}`}>Abrir o metrônomo</a></div>}
        {peca.dificuldades && <div><h3>O que está difícil</h3><p className="texto-livre">{peca.dificuldades}</p></div>}
        {peca.anotacoes && <div><h3>Anotações</h3><p className="texto-livre">{peca.anotacoes}</p></div>}
        {peca.referencia && <p>Projeto no Serenity: {peca.referencia.titulo}</p>}
      </section>
      <section className="painel" aria-labelledby="titulo-partes">
        <h2 id="titulo-partes">Partes para praticar</h2>
        {peca.trechos.length > 0 && <ul className="partes-peca">
          {peca.trechos.map(({ id, nome, dificuldade, resolvido }) => {
            const bpm = evolucaoDaPeca(repertorio, peca.id, id).atual
            return <li key={id}>
              <label className="interruptor">
                <input type="checkbox" checked={resolvido} onChange={(e) => mudarTrecho(id, { resolvido: e.currentTarget.checked })} />
                <span><strong>{nome}</strong><small>{[dificuldade, bpm && `${bpm} bpm`, resolvido && 'Resolvida'].filter(Boolean).join(' · ')}</small></span>
              </label>
              <button type="button" aria-label={`Remover a parte ${nome}`} onClick={() => guardar({ ...peca, trechos: peca.trechos.filter((trecho) => trecho.id !== id) })}>Remover</button>
            </li>
          })}
        </ul>}
        <NovoTrecho adicionar={(trecho) => guardar({ ...peca, trechos: [...peca.trechos, trecho] })} />
      </section>
      <section className="painel" aria-labelledby="titulo-anotar">
        <h2 id="titulo-anotar">Anotar uma prática</h2>
        <AnotarPratica key={peca.instrumento} peca={peca} bpmSugerido={atual} anotar={anotar} />
      </section>
      <section className="painel" aria-labelledby="titulo-evolucao">
        <h2 id="titulo-evolucao">Evolução</h2>
        {registros.length ? <HistoricoPratica registros={registros} peca={peca} remover={remover} /> : <p>As práticas que você anotar aparecem aqui.</p>}
      </section>
      <section className="painel" aria-labelledby="titulo-materiais">
        <h2 id="titulo-materiais">Materiais</h2>
        <MateriaisDaPeca vinculos={peca.vinculos} mudar={(vinculos) => guardar({ ...peca, vinculos })} />
      </section>
      <div className="acoes">
        <button type="button" onClick={() => definirEditando(true)}>Editar ficha</button>
        {confirmar ? <>
          <button type="button" onClick={() => {
            remover(peca.id)
            window.location.replace('#repertorio')
          }}>Apagar ficha e histórico</button>
          <button type="button" onClick={() => definirConfirmar(false)}>Cancelar</button>
        </> : <button type="button" onClick={() => definirConfirmar(true)}>Apagar</button>}
      </div>
    </>
  )
}
