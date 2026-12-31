import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import type { VisualizacaoTocar } from '../lib/aprendizado'
import { nomeNotaMidi } from '../lib/entradaNotas'
import { posicaoNaCascata, teclasDoTrecho, type AtaqueTocar, type EstadoTocar } from '../lib/tocar'
import type { EntradaNotas } from '../lib/usarEntradaNotas'

interface Propriedades {
  ataques: readonly AtaqueTocar[]
  estado: EstadoTocar
  entrada: EntradaNotas
  visualizacao: VisualizacaoTocar
  nomes: boolean
  cores: boolean
  reduzido: boolean
  destaque?: 'esperando' | 'acerto'
  errada?: number
}

const HORIZONTE = 4
// Largura confortável de uma tecla branca. Em telas maiores, o teclado ganha teclas em vez de esticá-las.
const LARGURA_TECLA = 72
const graus = [0, 0, 1, 1, 2, 3, 3, 4, 4, 5, 5, 6]
const sustenidos = [1, 3, 6, 8, 10]

function alturaNaPauta(nota: number, grave: boolean) {
  const grau = (Math.floor(nota / 12) - 5) * 7 + graus[nota % 12]
  return (grave ? 84 : 61) - grau * 4
}

function PautaDaMusica({ ataques, indice, cores }: { ataques: readonly AtaqueTocar[]; indice: number; cores: boolean }) {
  const janela = Math.floor(Math.min(indice, ataques.length - 1) / 7) * 7
  const visiveis = ataques.slice(janela, janela + 7)
  const alturas = visiveis.flatMap(({ notas }) => notas.map(({ nota, mao }) => alturaNaPauta(nota, mao === 'esquerda')))
  const topo = Math.min(0, ...alturas.map((altura) => altura - 28))
  const base = Math.max(154, ...alturas.map((altura) => altura + 12))
  const colunas = 430
  const x = (i: number) => 64 + i * 51
  return (
    <svg viewBox={`0 ${topo} ${colunas} ${base - topo}`} className="pauta-tocar" role="img" aria-label="Pauta da música com cursor de execução">
      <g stroke="currentColor" strokeWidth="1" opacity=".6">
        {[21, 29, 37, 45, 53, 92, 100, 108, 116, 124].map((y) => <path key={y} d={`M12 ${y}H417`} />)}
      </g>
      <path d="M31 65c12 5 8-13 3-31-6-21 5-30 8-21 7 13-23 27-19 40 4 12 19 3 15-6-2-6-9-6-10-1" fill="none" stroke="currentColor" strokeWidth="2" />
      <path d="M22 106c0-16 20-17 19-3-1 10-9 16-18 20m26-23h1m-1 8h1" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
      {indice < ataques.length && <rect x={x(indice - janela) - 15} y={topo + 8} width="31" height={base - topo - 16} rx="5" className="cursor-pauta" />}
      {visiveis.map(({ notas, pulso }, i) => (
        <g key={pulso}>
          {notas.map(({ nota, mao, duracao }) => {
            const grave = mao === 'esquerda'
            const y = alturaNaPauta(nota, grave)
            const linhas: number[] = []
            for (let linha = grave ? 132 : 61; linha <= y; linha += 8) linhas.push(linha)
            for (let linha = grave ? 84 : 13; linha >= y; linha -= 8) linhas.push(linha)
            return (
              <g key={`${mao}-${nota}`} className={cores ? `mao-${mao}` : 'mao-padrao'}>
                {linhas.map((linha) => <path key={linha} d={`M${x(i) - 10} ${linha}h20`} stroke="currentColor" />)}
                {sustenidos.includes(nota % 12) && <text x={x(i) - 17} y={y + 3}>♯</text>}
                <ellipse cx={x(i)} cy={y} rx="5.6" ry="3.7" fill={duracao >= 2 ? "none" : "currentColor"} stroke="currentColor" strokeWidth="1.3" transform={`rotate(-17 ${x(i)} ${y})`} />
                <path d={`M${x(i) + 5} ${y}v-21`} stroke="currentColor" strokeWidth="1.3" />
              </g>
            )
          })}
        </g>
      ))}
    </svg>
  )
}

export function VisualizadorTocar({ ataques, estado, entrada, visualizacao, nomes, cores, reduzido, destaque, errada }: Propriedades) {
  const viewport = useRef<HTMLDivElement>(null)
  const interior = useRef<HTMLDivElement>(null)
  const cascata = useRef<SVGSVGElement>(null)
  const [larguraVisivel, definirLarguraVisivel] = useState(0)
  const [larguraTela, definirLarguraTela] = useState(0)
  const [altura, definirAltura] = useState(205)
  const dedos = useRef(new Map<string, number>())
  const { tocarNaTela } = entrada
  const { largura, teclas } = useMemo(
    () => teclasDoTrecho(ataques.flatMap(({ notas }) => notas.map(({ nota }) => nota)), Math.floor(larguraTela / LARGURA_TECLA)),
    [ataques, larguraTela],
  )
  const centroPorNota = useMemo(() => new Map(teclas.map((tecla) => [tecla.nota, tecla.x + tecla.largura / 2])), [teclas])
  const alvo = ataques[estado.indice]
  const notasAlvo = alvo?.notas.map(({ nota }) => nota) ?? []
  const alvoDaVista = notasAlvo[0]
  const pulso = reduzido && estado.pulso !== alvo?.pulso ? Math.floor(estado.pulso * 2) / 2 : estado.pulso

  const larguraSvg = Math.max(1, larguraVisivel || largura)
  const escalaX = larguraSvg / Math.max(1, largura)

  useEffect(() => {
    const painel = interior.current
    if (!painel) return
    const medir = () => {
      definirLarguraVisivel(painel.clientWidth)
      definirLarguraTela(viewport.current?.clientWidth ?? 0)
      const medida = cascata.current?.clientHeight
      if (medida) definirAltura(medida)
    }
    const observador = new ResizeObserver(medir)
    observador.observe(painel)
    if (cascata.current) observador.observe(cascata.current)
    medir()
    return () => observador.disconnect()
  }, [visualizacao])

  useEffect(() => {
    const pressionadas = dedos.current
    return () => {
      for (const [origem, nota] of pressionadas) tocarNaTela(nota, 'soltar', origem)
      pressionadas.clear()
    }
  }, [tocarNaTela])

  useEffect(() => {
    const caixa = viewport.current
    const tecla = caixa?.querySelector<HTMLButtonElement>(`[data-nota="${alvoDaVista}"]`)
    if (!caixa || !tecla || caixa.clientWidth >= caixa.scrollWidth) return
    const teclaX = tecla.getBoundingClientRect().left - caixa.getBoundingClientRect().left
    if (teclaX >= 0 && teclaX + tecla.offsetWidth <= caixa.clientWidth) return
    caixa.scrollTo({ left: caixa.scrollLeft + teclaX - caixa.clientWidth / 2 + tecla.offsetWidth / 2, behavior: reduzido ? 'instant' : 'smooth' })
  }, [alvoDaVista, reduzido])

  function pressionar(nota: number, origem: string) {
    if (dedos.current.has(origem)) return
    dedos.current.set(origem, nota)
    tocarNaTela(nota, 'pressionar', origem)
  }

  function soltar(origem: string) {
    const nota = dedos.current.get(origem)
    if (nota === undefined) return
    dedos.current.delete(origem)
    tocarNaTela(nota, 'soltar', origem)
  }

  return (
    <div className="visual-tocar">
      {visualizacao !== 'cascata' && <PautaDaMusica ataques={ataques} indice={estado.indice} cores={cores} />}
      <div className="trilho-tocar" ref={viewport} style={{ '--largura-teclas': `${largura}px` } as CSSProperties}>
        <div className="trilho-interno" ref={interior}>
          {visualizacao !== 'pauta' && (
            <svg className="cascata-tocar" ref={cascata} viewBox={`0 0 ${larguraSvg} ${altura}`} preserveAspectRatio="none"
              role="img" aria-label="Cascata de notas alinhada às teclas">
              {teclas.filter(({ preta }) => !preta).map(({ nota, x }) => (
                <path key={nota} d={`M${x * escalaX} 0v${altura}`} className="guia-cascata" />
              ))}
              {ataques.slice(Math.max(0, estado.indice - 1)).filter(({ pulso: p }) => p >= pulso - 0.3 && p <= pulso + HORIZONTE)
                .map((grupo) => grupo.notas.map(({ nota, mao, duracao }) => {
                  const x = (centroPorNota.get(nota) ?? 0) * escalaX
                  const larguraBloco = Math.min(50, 26 * escalaX)
                  const base = Math.min(altura, posicaoNaCascata(grupo.pulso, pulso, altura, HORIZONTE))
                  const h = Math.max(19, Math.min(70, duracao * 30) * altura / 205)
                  const classe = grupo === alvo && destaque === 'esperando' ? 'bloque-cascata esperando'
                    : grupo.pulso < (alvo?.pulso ?? Infinity) && destaque === 'acerto' ? 'bloque-cascata aceso' : 'bloque-cascata'
                  return (
                    <g key={`${grupo.pulso}-${mao}-${nota}`} className={cores ? `mao-${mao}` : 'mao-padrao'}>
                      <rect x={x - larguraBloco / 2} y={base - h} width={larguraBloco} height={h} rx="5" className={classe} />
                      {nomes && base > 19 && <text x={x} y={base - 8} textAnchor="middle">{nomeNotaMidi(nota).split(' ')[0]}</text>}
                    </g>
                  )
                }))}
              <path d={`M0 ${altura - 1}H${larguraSvg}`} className="linha-cascata" />
            </svg>
          )}
          <div className="piano-tocar" role="group" aria-label="Teclado do trecho">
            {teclas.map(({ nota, preta, x, largura: tamanho }) => {
              const origem = `cascata-tecla-${nota}`
              const esperada = visualizacao !== 'pauta' && destaque === 'esperando' && notasAlvo.includes(nota)
              return (
                <button key={nota} type="button" className={preta ? 'piano-preta' : 'piano-branca'} aria-label={nomeNotaMidi(nota)}
                  data-nota={nota} data-esperada={esperada || undefined} data-erro={nota === errada || undefined}
                  data-ativa={entrada.pressionadas.some((tecla) => tecla.nota === nota) || undefined}
                  style={{ left: `${x / largura * 100}%`, width: `${tamanho / largura * 100}%` }}
                  onPointerDown={(e) => {
                    if (e.button !== 0) return
                    e.currentTarget.setPointerCapture(e.pointerId)
                    pressionar(nota, `cascata-toque-${e.pointerId}`)
                  }}
                  onPointerUp={(e) => soltar(`cascata-toque-${e.pointerId}`)}
                  onLostPointerCapture={(e) => soltar(`cascata-toque-${e.pointerId}`)}
                  onPointerCancel={(e) => soltar(`cascata-toque-${e.pointerId}`)}
                  onKeyDown={(e) => {
                    if (e.key !== ' ' && e.key !== 'Enter') return
                    e.preventDefault()
                    pressionar(nota, origem)
                  }}
                  onKeyUp={(e) => {
                    if (e.key !== ' ' && e.key !== 'Enter') return
                    e.preventDefault()
                    soltar(origem)
                  }}
                  onBlur={() => soltar(origem)}
                  onClick={(e) => {
                    if (e.detail !== 0) return
                    pressionar(nota, origem)
                    soltar(origem)
                  }}>
                  {nomes && <span>{nomeNotaMidi(nota)}</span>}
                </button>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}
