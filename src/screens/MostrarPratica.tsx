import { useEffect, useRef, useState } from 'react'
import type { ExemploSonoro, Pratica } from '../content/modelo'
import { modalidadePratica } from '../content/revisao'
import { criarTentativa } from '../lib/aparelho'
import { resumirHabilidade, type FonteTentativa, type Tentativa } from '../lib/aprendizado'
import { nomeNotaMidi, oitavaMidi } from '../lib/entradaNotas'
import { haSomGerado, somCorda, somNota, tocarNota, tocarSons } from '../lib/sintese'
import type { EntradaNotas } from '../lib/usarEntradaNotas'
import type { usarMicrofoneNotas } from '../lib/usarMicrofoneNotas'
import { prepararEscolha } from '../lib/variarEscolha'
import { BracoViolao } from './BracoViolao'
import { DiagramaAcorde } from './DiagramaAcorde'
import { EscutaGuiada } from './EscutaGuiada'
import { Pauta } from './Pauta'
import { PraticaAcorde } from './PraticaAcorde'
import { PraticaCoordenacao } from './PraticaCoordenacao'
import { PraticaRitmo } from './PraticaRitmo'
import { PraticaRoteiro } from './PraticaRoteiro'
import { TecladoNotas } from './TecladoNotas'

/** Depois de alguns enganos pelo microfone, a tentativa conta como feita com ajuda. Um ruído isolado não. */
const ENGANOS_DO_MICROFONE = 3

export function Ouvir({ exemplo }: { exemplo: ExemploSonoro }) {
  const [aviso, definirAviso] = useState('')
  async function tocar() {
    definirAviso('')
    try {
      await tocarSons(exemplo.passos.flatMap(({ notas, tempo, duracao }, indice) =>
        notas.map((nota) => (exemplo.timbre === 'corda' ? somCorda : somNota)(nota, tempo ?? indice * 0.62, duracao ?? 0.46, 0.2 / notas.length)),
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
  registrar: (tentativa: Tentativa) => void
  proximo: () => void
  rotuloProximo?: string
  /** Fica com a tela que hospeda a prática, para continuar ligado de uma pergunta à outra. */
  microfone?: ReturnType<typeof usarMicrofoneNotas>
}

function gerarPratica(pratica: Pratica, tentativas: readonly Tentativa[]) {
  if (pratica.tipo !== 'escolha') return pratica
  const dominado = 'variacao' in pratica && pratica.variacao.tipo === 'intervalo' &&
    resumirHabilidade(tentativas, pratica.habilidade, 'reconhecer').dominio === 1
  return prepararEscolha(pratica, Math.floor(Math.random() * 2 ** 32), dominado)
}

export function MostrarPratica({ pratica: modelo, tentativas, entrada, registrar, proximo, rotuloProximo = 'Continuar', microfone }: PropriedadesPratica) {
  const [pratica, definirPratica] = useState(() => gerarPratica(modelo, tentativas))
  const [resultado, definirResultado] = useState<boolean>()
  const [reinicio, definirReinicio] = useState(0)
  const registrada = useRef(false)
  const sequencia = useRef(0)
  const usouMidi = useRef(false)
  const enganos = useRef(0)
  const [retorno, definirRetorno] = useState('')
  const [ouvida, definirOuvida] = useState<number>()
  const [notasTocadas, definirNotasTocadas] = useState(0)
  const { assinar } = entrada

  const timbre = pratica.tipo === 'notas' && pratica.instrumento === 'violao' ? 'corda' : 'piano'

  function verificar(correto: boolean, fonte: FonteTentativa, descricao = '') {
    if (registrada.current) return
    registrada.current = true
    registrar(criarTentativa({
      habilidade: pratica.habilidade,
      resultado: correto ? 'acerto' : 'com-ajuda',
      modalidade: modalidadePratica(pratica),
      fonte,
    }))
    definirRetorno(descricao)
    definirResultado(correto)
  }

  useEffect(() => {
    if (pratica.tipo !== 'notas') return

    return assinar((evento) => {
      if (evento.tipo !== 'pressionar' || registrada.current) return

      if (evento.fonte === 'tela') void tocarNota(evento.nota, timbre).catch(() => {})
      if (evento.fonte === 'microfone') {
        if (haSomGerado()) return
        definirOuvida(evento.nota)
        if (evento.nota !== pratica.resposta[sequencia.current]) {
          enganos.current += 1
          return
        }
      }
      usouMidi.current ||= evento.fonte === 'midi'
      const fonte = evento.fonte === 'microfone' ? 'microfone' : usouMidi.current ? 'midi' : 'tela'
      if (evento.nota !== pratica.resposta[sequencia.current]) {
        verificar(false, fonte)
        return
      }
      sequencia.current += 1
      definirNotasTocadas(sequencia.current)
      if (sequencia.current === pratica.resposta.length) verificar(fonte !== 'microfone' || enganos.current < ENGANOS_DO_MICROFONE, fonte)
    })
  })

  return (
    <section className="painel" aria-labelledby="pergunta">
      <h2 id="pergunta">{pratica.pergunta}</h2>
      {pratica.notaNaPauta !== undefined && <Pauta nota={pratica.notaNaPauta} clave={pratica.clave} />}
      {pratica.diagrama && <DiagramaAcorde forma={pratica.diagrama} />}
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
              {pratica.instrumento === 'violao' ? <>
                <BracoViolao entrada={entrada} marcadas={pratica.diagrama?.casas} />
                <details className="outro-teclado">
                  <summary>Responder no teclado</summary>
                  <TecladoNotas entrada={entrada} oitavaInicial={oitavaMidi(pratica.resposta[0])} />
                </details>
              </> : <TecladoNotas entrada={entrada} oitavaInicial={oitavaMidi(pratica.resposta[0])} />}
              {microfone && <div className="acoes">
                <button type="button" aria-pressed={microfone.situacao === 'ouvindo'} disabled={microfone.situacao === 'pedindo'} onClick={() => {
                  if (microfone.situacao === 'ouvindo') microfone.desligar()
                  else void microfone.ligar()
                }}>{microfone.situacao === 'ouvindo' ? 'Microfone ligado' : pratica.instrumento === 'violao' ? 'Tocar no meu violão' : 'Tocar no meu instrumento'}</button>
              </div>}
              {microfone?.situacao === 'ouvindo' && <p role="status">{ouvida === undefined ? 'Toque uma nota por vez, perto do aparelho.' : `Ouvi ${nomeNotaMidi(ouvida)}.`}</p>}
              {microfone?.situacao === 'falhou' && <p role="status">O microfone não ficou disponível. Você pode responder na tela.</p>}
              {notasTocadas > 0 && pratica.resposta.length > 1 && <p role="status">
                {notasTocadas} {notasTocadas === 1 ? 'nota reconhecida' : 'notas reconhecidas'}. Continue a sequência.
              </p>}
            </>
          )}
          {pratica.tipo === 'ritmo' && <PraticaRitmo key={reinicio} pratica={pratica} entrada={entrada} verificar={verificar} />}
          {pratica.tipo === 'acorde' && <PraticaAcorde pratica={pratica} entrada={entrada} verificar={verificar} />}
          {pratica.tipo === 'coordenacao' && <PraticaCoordenacao key={reinicio} pratica={pratica} entrada={entrada} verificar={verificar} />}
          {pratica.tipo === 'roteiro' && <PraticaRoteiro key={reinicio} passos={pratica.passos} atalhos={pratica.atalhos} verificar={verificar} />}
          {pratica.tipo === 'escuta' && <EscutaGuiada pratica={pratica} verificar={verificar} />}
        </>
      )}
      {resultado !== undefined && (
        <>
          <div role="status">
            <strong>{resultado ? 'Isso mesmo.' : pratica.tipo === 'roteiro' ? 'Combinado. Ela volta logo para você retomar.' : 'Vamos ouvir e tentar de novo?'}</strong>
            {retorno && <p>{retorno}</p>}
            {pratica.tipo === 'escolha' && <p>Resposta certa: {pratica.resposta}.</p>}
            {(pratica.tipo === 'notas' || pratica.tipo === 'acorde') && <p>
              Resposta: {pratica.resposta.map(nomeNotaMidi).join(', ')}.
            </p>}
            <p>{pratica.explicacao}</p>
          </div>
          {pratica.tipo === 'escolha' && pratica.respostaSonora && <Ouvir exemplo={pratica.respostaSonora} />}
          {pratica.tipo === 'notas' && <Ouvir exemplo={{
            rotulo: pratica.resposta.length > 1 ? 'Ouvir a sequência' : 'Ouvir a nota',
            timbre,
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
              enganos.current = 0
              definirOuvida(undefined)
              definirNotasTocadas(0)
              definirPratica(gerarPratica(modelo, tentativas))
              definirResultado(undefined)
            }}>Tentar de novo</button>}
            <button type="button" onClick={proximo}>{rotuloProximo}</button>
          </div>
        </>
      )}
    </section>
  )
}
