import { useEffect, useRef, useState } from 'react'
import { formasDoAcorde } from '../../lib/acordes'
import { acordesDaBase, basesImproviso, compassoDaBase, notasParaImprovisar, tonsDoModo, type ModoImproviso } from '../../lib/improviso'
import { iniciarLaco, tocarNota } from '../../lib/sintese'
import type { EntradaNotas } from '../../lib/usarEntradaNotas'
import { BracoViolao } from '../BracoViolao'
import { DiagramaAcorde } from '../DiagramaAcorde'
import { TecladoNotas } from '../TecladoNotas'

const andamentos = [56, 64, 72, 80, 90, 100, 112]

export function Improviso({ entrada }: { entrada: EntradaNotas }) {
  const [modo, definirModo] = useState<ModoImproviso>('maior')
  const [classe, definirClasse] = useState(0)
  const [baseId, definirBase] = useState(basesImproviso[0].id)
  const [bpm, definirBpm] = useState(72)
  const [som, definirSom] = useState<'teclado' | 'violao'>('teclado')
  const [tocarEm, definirTocarEm] = useState<'teclado' | 'violao'>('teclado')
  const [escala, definirEscala] = useState<'penta' | 'completa'>('penta')
  const [situacao, definirSituacao] = useState<'parado' | 'iniciando' | 'tocando' | 'falhou'>('parado')
  const [atual, definirAtual] = useState<number>()
  const acordes = acordesDaBase(classe, baseId)
  const notas = notasParaImprovisar(classe, modo, escala)
  const base = useRef({ acordes, bpm, som })
  const laco = useRef<{ parar: () => void }>(undefined)
  const pedido = useRef(0)
  const avisos = useRef(new Set<number>())
  const { assinar } = entrada

  useEffect(() => { base.current = { acordes, bpm, som } })
  useEffect(() => assinar((evento) => {
    if (evento.tipo === 'pressionar' && evento.fonte === 'tela') void tocarNota(evento.nota, tocarEm === 'violao' ? 'corda' : 'piano').catch(() => {})
  }), [assinar, tocarEm])
  useEffect(() => {
    const pendentes = avisos.current
    return () => {
      pedido.current += 1
      laco.current?.parar()
      for (const id of pendentes) window.clearTimeout(id)
    }
  }, [])

  const tocando = situacao === 'tocando' || situacao === 'iniciando'
  async function alternar() {
    const numero = ++pedido.current
    if (tocando) {
      laco.current?.parar()
      definirSituacao('parado')
      return
    }
    definirSituacao('iniciando')
    try {
      const novo = await iniciarLaco((indice) => {
        const { acordes, bpm, som } = base.current
        return compassoDaBase(acordes[indice % acordes.length], bpm, som)
      }, (indice, inicioEm) => {
        const id = window.setTimeout(() => {
          avisos.current.delete(id)
          definirAtual(indice % base.current.acordes.length)
        }, Math.max(0, inicioEm - performance.now()))
        avisos.current.add(id)
      }, () => {
        for (const id of avisos.current) window.clearTimeout(id)
        avisos.current.clear()
        laco.current = undefined
        definirAtual(undefined)
        definirSituacao('parado')
      })
      if (numero !== pedido.current) novo.parar()
      else {
        laco.current = novo
        definirSituacao('tocando')
      }
    } catch {
      if (numero === pedido.current) definirSituacao('falhou')
    }
  }

  return (
    <>
      <section className="painel" aria-labelledby="titulo-improviso">
        <h2 id="titulo-improviso">Improviso</h2>
        <p>Ligue a base e crie por cima. Nada aqui é avaliado.</p>
        <div className="opcoes-tocar-grade">
          <label className="campo">Modo
            <select value={modo} onChange={(e) => {
              const novo = e.currentTarget.value as ModoImproviso
              definirModo(novo)
              definirBase(basesImproviso.find((item) => item.modo === novo)!.id)
            }}><option value="maior">Maior</option><option value="menor">Menor</option></select>
          </label>
          <label className="campo">Tom
            <select value={classe} onChange={(e) => definirClasse(Number(e.currentTarget.value))}>
              {tonsDoModo(modo).map(({ classe, cifra }) => <option key={classe} value={classe}>{cifra}</option>)}
            </select>
          </label>
          <label className="campo">Acordes
            <select value={baseId} onChange={(e) => definirBase(e.currentTarget.value)}>
              {basesImproviso.filter((item) => item.modo === modo).map(({ id, graus }) =>
                <option key={id} value={id}>{graus.map(({ romano }) => romano).join(' · ')}</option>)}
            </select>
          </label>
          <label className="campo">Andamento
            <select value={bpm} onChange={(e) => definirBpm(Number(e.currentTarget.value))}>{andamentos.map((item) => <option key={item} value={item}>{item} bpm</option>)}</select>
          </label>
        </div>
        <ol className="acordes-base" aria-label="Acordes da base">
          {acordes.map(({ cifra, romano }, i) => <li key={i} aria-current={atual === i || undefined}><strong>{cifra}</strong><small>{romano}</small></li>)}
        </ol>
        <div className="acoes">
          <button type="button" className="acao-principal" onClick={() => void alternar()}>{tocando ? 'Parar a base' : 'Ligar a base'}</button>
          <button type="button" aria-pressed={som === 'violao'} onClick={() => definirSom(som === 'violao' ? 'teclado' : 'violao')}>Base no violão</button>
        </div>
        {situacao === 'falhou' && <p role="status">Não deu para ligar o som. Tente de novo.</p>}
      </section>
      <section className="painel" aria-labelledby="titulo-notas-base">
        <h2 id="titulo-notas-base">Notas que combinam</h2>
        <div className="escolha-segmentada" role="group" aria-label="Escala">
          <button type="button" aria-pressed={escala === 'penta'} onClick={() => definirEscala('penta')}>Cinco notas</button>
          <button type="button" aria-pressed={escala === 'completa'} onClick={() => definirEscala('completa')}>Escala inteira</button>
        </div>
        <p className="notas-base">{notas.map(({ nome }) => nome).join(', ')}</p>
        <p>{escala === 'penta' ? 'As cinco notas funcionam sobre todos os acordes da base.' : 'Com a escala inteira, ouça onde repousar. As notas do acorde que está soando são as mais estáveis.'}</p>
        <div className="escolha-segmentada" role="group" aria-label="Onde tocar">
          <button type="button" aria-pressed={tocarEm === 'teclado'} onClick={() => definirTocarEm('teclado')}>Teclado</button>
          <button type="button" aria-pressed={tocarEm === 'violao'} onClick={() => definirTocarEm('violao')}>Violão</button>
        </div>
        {tocarEm === 'teclado' ? <TecladoNotas entrada={entrada} /> : <BracoViolao entrada={entrada} mostrarNomes />}
      </section>
      <details className="painel">
        <summary>Posições da base no violão</summary>
        <div className="formas-acorde">{[...new Map(acordes.map((acorde) => [acorde.cifra, acorde])).values()].map(({ cifra, fundamental, qualidade }) =>
          <DiagramaAcorde key={cifra} cifra={cifra} forma={formasDoAcorde(fundamental, qualidade)[0]} />)}</div>
      </details>
    </>
  )
}
