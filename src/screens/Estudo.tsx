import { useEffect, useRef, useState } from 'react'
import { licoesFundamentos } from '../content/fundamentos'
import type { ExemploSonoro, Licao, Pratica } from '../content/modelo'
import { criarTentativa } from '../lib/aparelho'
import { resumirHabilidade, type FonteTentativa, type Tentativa } from '../lib/aprendizado'
import { nomeNotaMidi } from '../lib/entradaNotas'
import type { Progresso } from '../lib/progresso'
import { pararSonsGerados, somNota, tocarSons } from '../lib/sintese'
import type { EntradaNotas } from '../lib/usarEntradaNotas'
import { Pauta } from './Pauta'
import { PraticaRitmo } from './PraticaRitmo'
import { TecladoNotas } from './TecladoNotas'

interface Propriedades {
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
  entrada: EntradaNotas
  registrar: Propriedades['registrar']
  proximo: () => void
}

function MostrarPratica({ pratica, entrada, registrar, proximo }: PropriedadesPratica) {
  const [resultado, definirResultado] = useState<boolean>()
  const [reinicio, definirReinicio] = useState(0)
  const registrada = useRef(false)
  const { assinar } = entrada

  function verificar(correto: boolean, fonte: FonteTentativa) {
    if (registrada.current) return
    registrada.current = true
    registrar(criarTentativa({
      habilidade: pratica.habilidade,
      resultado: correto ? 'acerto' : 'com-ajuda',
      modalidade: pratica.tipo === 'escolha' || pratica.tipo === 'escuta' ? 'reconhecer' : 'executar',
      fonte,
    }))
    definirResultado(correto)
  }

  useEffect(() => {
    if (pratica.tipo !== 'notas') return

    return assinar((evento) => {
      if (evento.tipo === 'pressionar') verificar(evento.nota === pratica.resposta[0], evento.fonte)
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
          {pratica.tipo === 'notas' && <TecladoNotas entrada={entrada} />}
          {pratica.tipo === 'ritmo' && <PraticaRitmo key={reinicio} pratica={pratica} entrada={entrada} verificar={verificar} />}
          {pratica.tipo === 'escuta' && (
            <>
              <ol>{pratica.passos.map((passo) => <li key={passo}>{passo}</li>)}</ol>
              <button type="button" onClick={proximo}>Concluir escuta</button>
            </>
          )}
        </>
      )}
      {resultado !== undefined && (
        <>
          <div role="status">
            <strong>{resultado ? 'Isso mesmo.' : 'Vamos ouvir e tentar de novo?'}</strong>
            {pratica.tipo === 'escolha' && <p>Resposta certa: {pratica.resposta}.</p>}
            {pratica.tipo === 'notas' && <p>Nota na pauta: {nomeNotaMidi(pratica.resposta[0])}.</p>}
            <p>{pratica.explicacao}</p>
          </div>
          {pratica.tipo === 'escolha' && pratica.respostaSonora && <Ouvir exemplo={pratica.respostaSonora} />}
          {pratica.tipo === 'notas' && <Ouvir exemplo={{ rotulo: 'Ouvir a nota', passos: [{ notas: pratica.resposta }] }} />}
          {pratica.tipo === 'ritmo' && <Ouvir exemplo={{
            rotulo: 'Ouvir a resposta',
            passos: pratica.pulso.map((pulso) => ({ notas: [67], tempo: pulso * 60 / pratica.bpm, duracao: 0.14 })),
          }} />}
          <div className="acoes">
            {!resultado && <button type="button" onClick={() => {
              definirReinicio((atual) => atual + 1)
              registrada.current = false
              definirResultado(undefined)
            }}>Tentar de novo</button>}
            <button type="button" onClick={proximo}>Continuar</button>
          </div>
        </>
      )}
    </section>
  )
}

export function Estudo({ dados, entrada, registrar }: Propriedades) {
  const [sessao, definirSessao] = useState<{ licao: Licao; etapa: 'leitura' | 'pratica'; indice: number }>()
  const [concluida, definirConcluida] = useState(false)
  const foco = useRef<HTMLHeadingElement>(null)
  const agora = Date.now()
  const revisao = licoesFundamentos.find(({ habilidade }) => {
    const data = resumirHabilidade(dados.tentativas, habilidade).proximaRevisao
    return data !== null && data <= agora
  })

  useEffect(() => {
    foco.current?.focus()
    return () => pararSonsGerados()
  }, [sessao])

  if (!sessao) {
    return (
      <>
        <h1 ref={foco} tabIndex={-1}>Estudo <small className="beta">beta</small></h1>
        <section className="painel">
          <h2>Fundamentos</h2>
          {concluida && <p role="status">Prática concluída. Volte quando quiser rever ou explorar outra lição.</p>}
          {revisao && <button type="button" onClick={() => definirSessao({ licao: revisao, etapa: 'pratica', indice: 0 })}>
            Revisar {revisao.titulo}
          </button>}
          <ol className="lista-licoes">
            {licoesFundamentos.map((licao) => (
              <li key={licao.id}>
                <button type="button" onClick={() => {
                  definirConcluida(false)
                  definirSessao({ licao, etapa: 'leitura', indice: 0 })
                }}>{licao.titulo}</button>
              </li>
            ))}
          </ol>
        </section>
      </>
    )
  }

  const { licao, etapa, indice } = sessao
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
      ) : (
        <MostrarPratica key={licao.praticas[indice].id} pratica={licao.praticas[indice]} entrada={entrada} registrar={registrar} proximo={() => {
          if (indice + 1 < licao.praticas.length) definirSessao({ ...sessao, indice: indice + 1 })
          else {
            definirConcluida(true)
            definirSessao(undefined)
          }
        }} />
      )}
    </>
  )
}
