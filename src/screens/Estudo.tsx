import { useEffect, useRef, useState } from 'react'
import { modalidadePratica, praticasDisponiveis, resumoDaLicao, selecionarRevisao } from '../content/revisao'
import { licoesFundamentos } from '../content/fundamentos'
import type { ExemploSonoro, Licao, Pratica } from '../content/modelo'
import { criarTentativa } from '../lib/aparelho'
import { resumirHabilidade, type FonteTentativa, type Tentativa } from '../lib/aprendizado'
import { nomeNotaMidi } from '../lib/entradaNotas'
import type { Progresso } from '../lib/progresso'
import { pararSonsGerados, somNota, tocarNota, tocarSons } from '../lib/sintese'
import type { EntradaNotas } from '../lib/usarEntradaNotas'
import { prepararEscolha } from '../lib/variarEscolha'
import { EscutaGuiada } from './EscutaGuiada'
import { PraticaAcorde } from './PraticaAcorde'
import { Pauta } from './Pauta'
import { PraticaRitmo } from './PraticaRitmo'
import { TecladoNotas } from './TecladoNotas'

interface Propriedades {
  ativo: boolean
  destino?: string
  tocarAtivo: boolean
  cadernoAtivo: boolean
  dados: Progresso
  entrada: EntradaNotas
  registrar: (tentativa: Tentativa) => void
}

function Ouvir({ exemplo }: { exemplo: ExemploSonoro }) {
  const [aviso, definirAviso] = useState('')
  async function tocar() {
    definirAviso('')
    try {
      await tocarSons(exemplo.passos.flatMap(({ notas, tempo, duracao }, indice) =>
        notas.map((nota) => somNota(nota, tempo ?? indice * 0.62, duracao ?? 0.46, 0.2 / notas.length)),
      ))
    } catch {
      definirAviso('Não deu para tocar o som. Toque de novo para tentar ouvir.')
    }
  }

  return (
    <>
      <button type="button" onClick={() => void tocar()}>{exemplo.rotulo}</button>
      {aviso && <p role="status">{aviso}</p>}
    </>
  )
}

interface PropriedadesPratica {
  pratica: Pratica
  tentativas: readonly Tentativa[]
  entrada: EntradaNotas
  registrar: Propriedades['registrar']
  proximo: () => void
}

function gerarPratica(pratica: Pratica, tentativas: readonly Tentativa[]) {
  if (pratica.tipo !== 'escolha') return pratica
  const dominado = 'variacao' in pratica && pratica.variacao.tipo === 'intervalo' &&
    resumirHabilidade(tentativas, pratica.habilidade, 'reconhecer').dominio === 1
  return prepararEscolha(pratica, Math.floor(Math.random() * 2 ** 32), dominado)
}

function MostrarPratica({ pratica: modelo, tentativas, entrada, registrar, proximo }: PropriedadesPratica) {
  const [pratica, definirPratica] = useState(() => gerarPratica(modelo, tentativas))
  const [resultado, definirResultado] = useState<boolean>()
  const [reinicio, definirReinicio] = useState(0)
  const registrada = useRef(false)
  const sequencia = useRef(0)
  const usouMidi = useRef(false)
  const [notasTocadas, definirNotasTocadas] = useState(0)
  const { assinar } = entrada

  function verificar(correto: boolean, fonte: FonteTentativa) {
    if (registrada.current) return
    registrada.current = true
    registrar(criarTentativa({
      habilidade: pratica.habilidade,
      resultado: correto ? 'acerto' : 'com-ajuda',
      modalidade: modalidadePratica(pratica),
      fonte,
    }))
    definirResultado(correto)
  }

  useEffect(() => {
    if (pratica.tipo !== 'notas') return

    return assinar((evento) => {
      if (evento.tipo !== 'pressionar' || registrada.current) return

      if (evento.fonte === 'tela') void tocarNota(evento.nota).catch(() => {})
      usouMidi.current ||= evento.fonte === 'midi'
      const fonte = usouMidi.current ? 'midi' : 'tela'
      if (evento.nota !== pratica.resposta[sequencia.current]) {
        verificar(false, fonte)
        return
      }
      sequencia.current += 1
      definirNotasTocadas(sequencia.current)
      if (sequencia.current === pratica.resposta.length) verificar(true, fonte)
    })
  })

  return (
    <section className="painel" aria-labelledby="pergunta">
      <h2 id="pergunta">{pratica.pergunta}</h2>
      {'notaNaPauta' in pratica && pratica.notaNaPauta !== undefined && <Pauta nota={pratica.notaNaPauta} />}
      {resultado === undefined && (
        <>
          {'exemplo' in pratica && pratica.exemplo && <Ouvir exemplo={pratica.exemplo} />}
          {pratica.tipo === 'escolha' && (
            <div className="acoes">
              {pratica.opcoes.map((opcao) => (
                <button key={opcao} type="button" onClick={() => verificar(opcao === pratica.resposta, 'tela')}>{opcao}</button>
              ))}
            </div>
          )}
          {pratica.tipo === 'notas' && (
            <>
              <TecladoNotas entrada={entrada} />
              {notasTocadas > 0 && pratica.resposta.length > 1 && <p role="status">
                {notasTocadas} {notasTocadas === 1 ? 'nota reconhecida' : 'notas reconhecidas'}. Continue a sequência.
              </p>}
            </>
          )}
          {pratica.tipo === 'ritmo' && <PraticaRitmo key={reinicio} pratica={pratica} entrada={entrada} verificar={verificar} />}
          {pratica.tipo === 'acorde' && <PraticaAcorde pratica={pratica} entrada={entrada} verificar={verificar} />}
          {pratica.tipo === 'escuta' && <EscutaGuiada pratica={pratica} verificar={verificar} />}
        </>
      )}
      {resultado !== undefined && (
        <>
          <div role="status">
            <strong>{resultado ? 'Isso mesmo.' : 'Vamos ouvir e tentar de novo?'}</strong>
            {pratica.tipo === 'escolha' && <p>Resposta certa: {pratica.resposta}.</p>}
            {(pratica.tipo === 'notas' || pratica.tipo === 'acorde') && <p>
              {pratica.tipo === 'notas' && pratica.notaNaPauta !== undefined ? 'Nota na pauta' : 'Resposta'}: {pratica.resposta.map(nomeNotaMidi).join(', ')}.
            </p>}
            <p>{pratica.explicacao}</p>
          </div>
          {pratica.tipo === 'escolha' && pratica.respostaSonora && <Ouvir exemplo={pratica.respostaSonora} />}
          {pratica.tipo === 'notas' && <Ouvir exemplo={{
            rotulo: pratica.resposta.length > 1 ? 'Ouvir a sequência' : 'Ouvir a nota',
            passos: pratica.resposta.map((nota) => ({ notas: [nota] })),
          }} />}
          {pratica.tipo === 'acorde' && <Ouvir exemplo={{
            rotulo: 'Ouvir o acorde certo', passos: [{ notas: pratica.resposta, duracao: 1.2 }],
          }} />}
          {pratica.tipo === 'ritmo' && <Ouvir exemplo={{
            rotulo: 'Ouvir a resposta',
            passos: pratica.pulso.map((pulso) => ({ notas: [67], tempo: pulso * 60 / pratica.bpm, duracao: 0.14 })),
          }} />}
          <div className="acoes">
            {!resultado && <button type="button" onClick={() => {
              definirReinicio((atual) => atual + 1)
              registrada.current = false
              sequencia.current = 0
              usouMidi.current = false
              definirNotasTocadas(0)
              definirPratica(gerarPratica(modelo, tentativas))
              definirResultado(undefined)
            }}>Tentar de novo</button>}
            <button type="button" onClick={proximo}>Continuar</button>
          </div>
        </>
      )}
    </section>
  )
}

export function Estudo({ ativo, destino, tocarAtivo, cadernoAtivo, dados, entrada, registrar }: Propriedades) {
  const [sessao, definirSessao] = useState<{ licao: Licao; praticas: Pratica[]; etapa: 'leitura' | 'pratica'; indice: number }>()
  const [concluida, definirConcluida] = useState(false)
  const foco = useRef<HTMLHeadingElement>(null)
  const pedidoAtendido = useRef<string>(undefined)
  const agora = Date.now()
  const revisao = ativo && !sessao ? selecionarRevisao(licoesFundamentos, dados.tentativas, agora) : undefined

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
    if (destino === 'revisar') {
      const pendente = selecionarRevisao(licoesFundamentos, dados.tentativas, Date.now())
      if (pendente) definirSessao({ licao: pendente.licao, praticas: pendente.praticas, etapa: 'pratica', indice: 0 })
      else definirSessao(undefined)
    } else {
      const licao = licoesFundamentos.find(({ id }) => id === destino)
      if (licao) definirSessao({ licao, praticas: praticasDisponiveis(licao, dados.tentativas), etapa: 'leitura', indice: 0 })
    }
    definirConcluida(false)
  }, [ativo, destino, dados.tentativas])

  if (!sessao) {
    return (
      <>
        <h1 ref={foco} tabIndex={-1}>Estudo <small className="beta">beta</small></h1>
        <div className="acoes">
          {tocarAtivo && <a className="acao" href="#tocar">Tocar <small className="beta">beta</small></a>}
          {cadernoAtivo && <a className="acao" href="#caderno">Caderno <small className="beta">beta</small></a>}
        </div>
        <section className="painel">
          <h2>Fundamentos</h2>
          {concluida && <p role="status">Prática concluída. Volte quando quiser rever ou explorar outra lição.</p>}
          {revisao && <button type="button" onClick={() => definirSessao({ licao: revisao.licao, praticas: revisao.praticas, etapa: 'pratica', indice: 0 })}>
            Revisar {revisao.licao.titulo}
          </button>}
          <ol className="lista-licoes">
            {licoesFundamentos.map((licao) => {
              const resumo = resumoDaLicao(licao, dados.tentativas, agora)
              const idResumo = `resumo-${licao.id}`
              return (
                <li key={licao.id}>
                  <button type="button" aria-describedby={idResumo} onClick={() => {
                    definirConcluida(false)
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
        </section>
      </>
    )
  }

  const { licao, praticas, etapa, indice } = sessao
  const pagina = licao.paginas[indice]
  return (
    <>
      <button type="button" className="estudo-voltar" onClick={() => definirSessao(undefined)}>Voltar a Fundamentos</button>
      <h1 ref={foco} tabIndex={-1}>{licao.titulo}</h1>
      {etapa === 'leitura' ? (
        <section className="painel">
          <h2>{pagina.titulo}</h2>
          <p>{pagina.texto}</p>
          <div className="acoes">{pagina.exemplos?.map((exemplo) => <Ouvir key={exemplo.rotulo} exemplo={exemplo} />)}</div>
          <button className="acao-principal" type="button" onClick={() => {
            definirSessao(indice + 1 < licao.paginas.length
              ? { ...sessao, indice: indice + 1 }
              : { ...sessao, etapa: 'pratica', indice: 0 })
          }}>{indice + 1 < licao.paginas.length ? 'Próxima explicação' : 'Praticar'}</button>
        </section>
      ) : (ativo || praticas[indice].tipo === 'escuta') && (
        <MostrarPratica key={praticas[indice].id} pratica={praticas[indice]} tentativas={dados.tentativas} entrada={entrada} registrar={registrar} proximo={() => {
          if (indice + 1 < praticas.length) definirSessao({ ...sessao, indice: indice + 1 })
          else {
            definirConcluida(true)
            definirSessao(undefined)
          }
        }} />
      )}
    </>
  )
}
