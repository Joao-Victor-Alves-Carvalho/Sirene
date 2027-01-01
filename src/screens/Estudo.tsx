import { useEffect, useRef, useState } from 'react'
import { licoesFundamentos } from '../content/fundamentos'
import type { Atalho, Licao, Pratica } from '../content/modelo'
import { licoesAtivas, licoesDoPercurso, percursos, type Percurso } from '../content/percursos'
import { praticasDisponiveis, resumoDaLicao, selecionarRevisao } from '../content/revisao'
import type { Tentativa } from '../lib/aprendizado'
import type { Progresso } from '../lib/progresso'
import { pararSonsGerados } from '../lib/sintese'
import type { EntradaNotas } from '../lib/usarEntradaNotas'
import { usarMicrofoneNotas } from '../lib/usarMicrofoneNotas'
import { DiagramaAcorde } from './DiagramaAcorde'
import { MostrarPratica, Ouvir } from './MostrarPratica'

interface Propriedades {
  ativo: boolean
  destino?: string
  percursosAtivos: boolean
  atalhos: readonly Atalho[]
  /** Diz se o lugar de um atalho está ligado em Ajustes. */
  alcancavel: (destino: string) => boolean
  dados: Progresso
  entrada: EntradaNotas
  registrar: (tentativa: Tentativa) => void
  escolherPercurso: (id: Percurso['id']) => void
}

export function Estudo({ ativo, destino, percursosAtivos, atalhos, alcancavel, dados, entrada, registrar, escolherPercurso }: Propriedades) {
  const [sessao, definirSessao] = useState<{ licao: Licao; praticas: Pratica[]; etapa: 'leitura' | 'pratica'; indice: number }>()
  const [concluida, definirConcluida] = useState<Licao>()
  const foco = useRef<HTMLHeadingElement>(null)
  const pedidoAtendido = useRef<string>(undefined)
  const agora = Date.now()
  const licoes = licoesAtivas(percursosAtivos)
  const percurso = percursos.find(({ id }) => id === dados.ajustes.percurso) ?? percursos[0]
  const revisao = ativo && !sessao ? selecionarRevisao(licoes, dados.tentativas, agora) : undefined
  const microfone = usarMicrofoneNotas(entrada.tocarMicrofone, ativo && sessao?.etapa === 'pratica')

  useEffect(() => {
    if (!ativo) return
    foco.current?.focus()
    return () => pararSonsGerados()
  }, [ativo, sessao])

  useEffect(() => {
    if (!destino) {
      pedidoAtendido.current = undefined
      return
    }
    if (!ativo || pedidoAtendido.current === destino) return
    pedidoAtendido.current = destino
    const trilha = percursosAtivos && percursos.find(({ id }) => `percurso-${id}` === destino)
    if (trilha) {
      escolherPercurso(trilha.id)
      definirSessao(undefined)
    } else if (destino === 'revisar') {
      const pendente = selecionarRevisao(licoes, dados.tentativas, Date.now())
      if (pendente) definirSessao({ licao: pendente.licao, praticas: pendente.praticas, etapa: 'pratica', indice: 0 })
      else definirSessao(undefined)
    } else {
      const licao = licoes.find(({ id }) => id === destino)
      if (licao) definirSessao({ licao, praticas: praticasDisponiveis(licao, dados.tentativas), etapa: 'leitura', indice: 0 })
    }
    definirConcluida(undefined)
  }, [ativo, destino, dados.tentativas, licoes, percursosAtivos, escolherPercurso])

  if (!sessao) {
    const lista = (daLista: readonly Licao[]) => (
      <ol className="lista-licoes">
        {daLista.map((licao) => {
          const resumo = resumoDaLicao(licao, dados.tentativas, agora)
          const idResumo = `resumo-${licao.id}`
          return (
            <li key={licao.id}>
              <button type="button" aria-describedby={idResumo} onClick={() => {
                definirConcluida(undefined)
                definirSessao({ licao, praticas: praticasDisponiveis(licao, dados.tentativas), etapa: 'leitura', indice: 0 })
              }}>{licao.titulo}</button>
              <div id={idResumo} className="resumo-licao">
                <span>{resumo.nivel}</span>
                {resumo.revisaoDisponivel && <span className="revisao-disponivel">Revisão disponível</span>}
              </div>
            </li>
          )
        })}
      </ol>
    )
    const continuar = concluida?.continuar?.filter(({ destino }) => alcancavel(destino)) ?? []
    return (
      <>
        <h1 ref={foco} tabIndex={-1}>Estudo <small className="beta">beta</small></h1>
        {atalhos.length > 0 && <div className="acoes">
          {atalhos.map(({ rotulo, destino }) => <a className="acao" key={destino} href={destino}>{rotulo}</a>)}
        </div>}
        {(concluida || revisao) && <section className="painel">
          {concluida && <p role="status">Prática concluída. Volte quando quiser rever ou explorar outra lição.</p>}
          {continuar.length > 0 && <div className="acoes">
            {continuar.map(({ rotulo, destino }) => <a className="acao" key={destino} href={destino}>{rotulo}</a>)}
          </div>}
          {revisao && <button type="button" onClick={() => definirSessao({ licao: revisao.licao, praticas: revisao.praticas, etapa: 'pratica', indice: 0 })}>
            Revisar {revisao.licao.titulo}
          </button>}
        </section>}
        {percursosAtivos ? (
          <section className="painel" aria-labelledby="titulo-percurso">
            <div className="escolha-segmentada" role="group" aria-label="Percurso">
              {percursos.map(({ id, nome }) => <button key={id} type="button" aria-pressed={id === percurso.id} onClick={() => escolherPercurso(id)}>{nome}</button>)}
            </div>
            <h2 id="titulo-percurso">{percurso.nome}</h2>
            <p>{percurso.descricao} São {licoesDoPercurso(percurso).length} lições. Comece por qualquer uma.</p>
            {percurso.modulos.map(({ nome, licoes }) => <div className="modulo-percurso" key={nome}>
              <h3>{nome}</h3>
              {lista(licoes)}
            </div>)}
          </section>
        ) : (
          <section className="painel">
            <h2>Fundamentos</h2>
            {lista(licoesFundamentos)}
          </section>
        )}
      </>
    )
  }

  const { licao, praticas, etapa, indice } = sessao
  const pagina = licao.paginas[indice]
  const presente = praticas[indice]?.tipo
  return (
    <>
      <button type="button" className="estudo-voltar" onClick={() => definirSessao(undefined)}>Voltar às lições</button>
      <h1 ref={foco} tabIndex={-1}>{licao.titulo}</h1>
      {etapa === 'leitura' ? (
        <section className="painel">
          <h2>{pagina.titulo}</h2>
          <p>{pagina.texto}</p>
          {pagina.formas && <div className="formas-acorde">{pagina.formas.map(({ cifra, forma }) => <DiagramaAcorde key={cifra} cifra={cifra} forma={forma} />)}</div>}
          <div className="acoes">{pagina.exemplos?.map((exemplo) => <Ouvir key={exemplo.rotulo} exemplo={exemplo} />)}</div>
          <button className="acao-principal" type="button" onClick={() => {
            definirSessao(indice + 1 < licao.paginas.length
              ? { ...sessao, indice: indice + 1 }
              : { ...sessao, etapa: 'pratica', indice: 0 })
          }}>{indice + 1 < licao.paginas.length ? 'Próxima explicação' : 'Praticar'}</button>
        </section>
      ) : (ativo || presente === 'escuta' || presente === 'roteiro') && (
        <MostrarPratica key={praticas[indice].id} pratica={praticas[indice]} tentativas={dados.tentativas} entrada={entrada} registrar={registrar} microfone={microfone} proximo={() => {
          if (indice + 1 < praticas.length) definirSessao({ ...sessao, indice: indice + 1 })
          else {
            definirConcluida(licao)
            definirSessao(undefined)
          }
        }} />
      )}
    </>
  )
}
