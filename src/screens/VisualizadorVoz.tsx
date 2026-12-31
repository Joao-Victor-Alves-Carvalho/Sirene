import { useEffect, useRef, useState } from 'react'
import type { NotaCantada, RetornoNota } from '../lib/cantar'
import { nomeNotaMidi } from '../lib/entradaNotas'

export interface PontoDaVoz {
  instante: number
  /** Altura em semitons, já na oitava da melodia. `undefined` é silêncio. */
  altura?: number
}

/** Voz já cantada, na posição da melodia em que cada altura soou. */
export interface PontoCantado {
  pulso: number
  altura?: number
}

interface Propriedades {
  notas: readonly NotaCantada[]
  pulso: number
  indice: number
  bpm: number
  trilha: readonly PontoDaVoz[]
  agora: number
  oculta?: boolean
  retornos?: readonly RetornoNota[]
  /** Mostra a melodia toda de uma vez, com o que foi cantado por cima. */
  inteira?: boolean
  cantado?: readonly PontoCantado[]
}

const LARGURA_PULSO = 78
const FOLGA = 3
const marcas: Record<RetornoNota, string> = { centro: '✓', abaixo: '↓', acima: '↑', 'pouco-som': '·' }

export function VisualizadorVoz({ notas, pulso, indice, bpm, trilha, agora, oculta = false, retornos, inteira = false, cantado }: Propriedades) {
  const quadro = useRef<HTMLDivElement>(null)
  const [{ largura, altura }, definirMedida] = useState({ largura: 340, altura: 240 })

  useEffect(() => {
    const painel = quadro.current
    if (!painel) return
    const observador = new ResizeObserver(() => {
      if (painel.clientWidth && painel.clientHeight) definirMedida({ largura: painel.clientWidth, altura: painel.clientHeight })
    })
    observador.observe(painel)
    return () => observador.disconnect()
  }, [])

  const alturas = notas.map(({ nota }) => nota)
  const menor = Math.min(...alturas) - FOLGA
  const maior = Math.max(...alturas) + FOLGA
  const passo = altura / (maior - menor + 1)
  const y = (nota: number) => (maior - Math.max(menor, Math.min(maior, nota)) + 0.5) * passo
  const total = notas.at(-1)!.pulso + notas.at(-1)!.duracao
  const cursor = inteira ? 12 : largura * 0.3
  const escala = inteira ? Math.min(LARGURA_PULSO, (largura - 24) / total) : LARGURA_PULSO
  const x = (p: number) => cursor + (p - (inteira ? 0 : pulso)) * escala
  const barra = Math.min(30, Math.max(16, passo * 1.5))

  // A linha da voz corre no mesmo ritmo das notas e se parte nos silêncios.
  const linha = inteira ? (cantado ?? []).map(({ pulso: p, altura: a }) => ({ px: x(p), altura: a }))
    : trilha.map((ponto) => ({ px: cursor - (agora - ponto.instante) / 60_000 * bpm * escala, altura: ponto.altura }))
  let caminho = ''
  let ligado = false
  for (const ponto of linha) {
    if (ponto.altura === undefined) {
      ligado = false
      continue
    }
    const { px } = ponto
    if (px < -20 || px > largura) continue
    caminho += `${ligado ? 'L' : 'M'}${px.toFixed(1)} ${y(ponto.altura).toFixed(1)}`
    ligado = true
  }
  const voz = inteira ? undefined : trilha.at(-1)?.altura

  return (
    <div className="visual-voz" ref={quadro}>
      <svg viewBox={`0 0 ${largura} ${altura}`} role="img"
        aria-label={oculta ? 'Linha da sua voz. As notas estão escondidas.' : 'Notas da melodia e linha da sua voz'}>
        {!oculta && [...new Set(alturas)].map((nota) => <path key={nota} d={`M0 ${y(nota)}H${largura}`} className="guia-voz-linha" />)}
        {!oculta && notas.map(({ nota, pulso: p, duracao }, i) => {
          const inicio = x(p)
          const tamanho = Math.max(3, duracao * escala - (escala < 30 ? 2 : 4))
          if (inicio > largura || inicio + tamanho < 0) return null
          const retorno = retornos?.[i]
          const classe = retorno ? `nota-voz ${retorno}` : i < indice ? 'nota-voz passada' : i === indice ? 'nota-voz atual' : 'nota-voz'
          return (
            <g key={p} className={classe}>
              <rect x={inicio} y={y(nota) - barra / 2} width={tamanho} height={barra} rx={6} />
              {retorno && <text className="marca-voz" x={inicio + tamanho / 2} y={y(nota) - barra / 2 - 7}>{marcas[retorno]}</text>}
              {tamanho > 34 && <text x={inicio + 7} y={y(nota) + 5}>{nomeNotaMidi(nota).split(' ')[0]}</text>}
            </g>
          )
        })}
        {!inteira && <path d={`M${cursor} 0V${altura}`} className="cursor-voz" />}
        {caminho && <path d={caminho} className="linha-voz" />}
        {voz !== undefined && <circle cx={cursor} cy={y(voz)} r={8} className="ponto-voz" />}
      </svg>
    </div>
  )
}
