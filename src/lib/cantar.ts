import type { MusicaTocar, TrechoTocar } from '../content/repertorioTocar'
import type { IdHabilidade } from './aprendizado'
import type { ExtensaoVocal } from './exerciciosVoz'
import { frequenciaParaMidi } from './pitch'
import { frequenciaMidi } from './sintese'
import type { NotaTocar } from './tocar'

export interface NotaCantada {
  nota: number
  pulso: number
  duracao: number
}

/** Meio caminho até a nota vizinha. Dentro disso, a voz está mais perto do alvo do que de qualquer outra nota. */
export const TOLERANCIA_VOZ = 50

/** Faixas usadas enquanto a extensão confortável não foi medida. */
export const faixasIniciais = {
  grave: { nome: 'Grave', faixa: { grave: 45, aguda: 62 } },
  media: { nome: 'Média', faixa: { grave: 50, aguda: 67 } },
  aguda: { nome: 'Aguda', faixa: { grave: 57, aguda: 74 } },
} as const
export type FaixaInicial = keyof typeof faixasIniciais

const cantaveis = new Set(['ode-alegria', 'brilha-estrelinha', 'frere-jacques', 'noite-feliz', 'canone-pachelbel'])
export const temMelodiaCantavel = ({ id }: Pick<MusicaTocar, 'id'>) => cantaveis.has(id)

export const habilidadeDeCanto = (habilidade: IdHabilidade, memoria = false): IdHabilidade =>
  `cantar.${habilidade.replace(/^tocar\./, '')}${memoria ? '.memoria' : ''}`

/** A melodia é a nota mais aguda de cada ataque da mão direita, ou da única mão do trecho. */
export function melodiaDoTrecho(notas: readonly NotaTocar[]): NotaCantada[] {
  const direita = notas.filter(({ mao }) => mao === 'direita')
  const porPulso = new Map<number, NotaTocar>()
  for (const nota of direita.length ? direita : notas) {
    const atual = porPulso.get(nota.pulso)
    if (!atual || nota.nota > atual.nota) porPulso.set(nota.pulso, nota)
  }
  const melodia = [...porPulso.values()].sort((a, b) => a.pulso - b.pulso)
  const inicio = melodia[0]?.pulso ?? 0
  return melodia.map(({ nota, pulso, duracao }, i) => ({
    nota, pulso: pulso - inicio, duracao: Math.min(duracao, (melodia[i + 1]?.pulso ?? Infinity) - pulso),
  }))
}

/** Semitons que levam as notas ao meio da faixa, ou `undefined` quando elas não cabem. */
export function transposicaoParaVoz(notas: readonly { nota: number }[], { grave, aguda }: ExtensaoVocal): number | undefined {
  if (!notas.length) return
  const alturas = notas.map(({ nota }) => nota)
  const menor = Math.min(...alturas)
  const maior = Math.max(...alturas)
  if (maior - menor > aguda - grave) return
  const centro = Math.round((grave + aguda - menor - maior) / 2)
  return Math.max(grave - menor, Math.min(aguda - maior, centro))
}

/** Mantém o mesmo tom em toda a música quando ela cabe na voz. Senão, ajusta só o trecho. */
export function tomDoTrecho(trechos: readonly TrechoTocar[], trecho: TrechoTocar, faixa: ExtensaoVocal): number | undefined {
  return transposicaoParaVoz(trechos.flatMap(({ notas }) => melodiaDoTrecho(notas)), faixa)
    ?? transposicaoParaVoz(melodiaDoTrecho(trecho.notas), faixa)
}

/** Distância em cents, na oitava mais próxima. Cantar uma oitava abaixo ou acima também é acertar a nota. */
export function desvioDaNota(frequencia: number, nota: number): number {
  const cents = 1200 * Math.log2(frequencia / frequenciaMidi(nota))
  return cents - 1200 * Math.round(cents / 1200)
}

export interface EstadoEscuta {
  indice: number
  /** Milissegundos acumulados perto da nota atual. */
  firme: number
  /** Notas diferentes da melodia que a voz sustentou no caminho. */
  trocas: number
  fora: { nota: number; tempo: number }
}

export const escutaInicial: EstadoEscuta = { indice: 0, firme: 0, trocas: 0, fora: { nota: -1, tempo: 0 } }

const TROCA_SUSTENTADA = 320

/** Avança quando a voz permanece na nota esperada. Silêncio e respiração não desfazem o que já foi cantado. */
export function escutarNota(
  estado: EstadoEscuta, notas: readonly Pick<NotaCantada, 'nota'>[], frequencia: number | undefined,
  intervalo: number, necessario: number,
): EstadoEscuta {
  const alvo = notas[estado.indice]
  if (!alvo) return estado
  const tempo = Math.max(0, Math.min(120, intervalo))
  if (frequencia === undefined) return { ...estado, fora: escutaInicial.fora }

  if (Math.abs(desvioDaNota(frequencia, alvo.nota)) <= TOLERANCIA_VOZ) {
    const firme = estado.firme + tempo
    return firme >= necessario
      ? { ...estado, indice: estado.indice + 1, firme: 0, fora: escutaInicial.fora }
      : { ...estado, firme, fora: escutaInicial.fora }
  }

  const firme = Math.max(0, estado.firme - tempo)
  const anterior = notas[estado.indice - 1]
  if (anterior && Math.abs(desvioDaNota(frequencia, anterior.nota)) <= TOLERANCIA_VOZ) return { ...estado, firme }

  const nota = frequenciaParaMidi(frequencia) % 12
  const soma = nota === estado.fora.nota ? estado.fora.tempo + tempo : tempo
  const completou = soma >= TROCA_SUSTENTADA && (nota !== estado.fora.nota || estado.fora.tempo < TROCA_SUSTENTADA)
  return { ...estado, firme, fora: { nota, tempo: soma }, trocas: estado.trocas + Number(completou) }
}

/** Tempo de permanência pedido em espera: proporcional à nota, sem exigir fôlego nas longas. */
export const permanencia = (duracao: number, bpm: number) => Math.max(220, Math.min(650, duracao * 60_000 / bpm * 0.45))

export type RetornoNota = 'centro' | 'abaixo' | 'acima' | 'pouco-som'

export interface AmostraCantada {
  pulso: number
  frequencia?: number
}

const mediana = (valores: number[]) => valores.sort((a, b) => a - b)[Math.floor(valores.length / 2)]

/** Avalia cada nota pela maior parte do seu tempo, sem contar o ataque, em que a voz ainda está chegando. */
export function avaliarNoTempo(amostras: readonly AmostraCantada[], notas: readonly NotaCantada[]): RetornoNota[] {
  return notas.map(({ nota, pulso, duracao }) => {
    const janela = amostras.filter((a) => a.pulso >= pulso + duracao * 0.2 && a.pulso < pulso + duracao)
    const desvios = janela.flatMap(({ frequencia }) => frequencia === undefined ? [] : [desvioDaNota(frequencia, nota)])
    if (!desvios.length || desvios.length < janela.length * 0.35) return 'pouco-som'
    const centro = mediana(desvios)
    return Math.abs(centro) <= TOLERANCIA_VOZ ? 'centro' : centro < 0 ? 'abaixo' : 'acima'
  })
}

export const cantouComSeguranca = (retornos: readonly RetornoNota[]) =>
  retornos.length > 0 && retornos.filter((retorno) => retorno === 'centro').length >= retornos.length * 0.8

export const TAMANHOS_ECO = [2, 3, 4, 5] as const
export type TamanhoEco = typeof TAMANHOS_ECO[number]
export const habilidadeDeEco = (tamanho: TamanhoEco): IdHabilidade => `voz.eco-${tamanho}`

/** Frases por graus vizinhos no começo e com saltos pequenos nas maiores, dentro de cinco notas da escala maior. */
export function gerarEco(tamanho: TamanhoEco, { grave, aguda }: ExtensaoVocal, sortear: () => number = Math.random): number[] {
  const base = Math.max(grave, Math.min(aguda - 7, Math.round((grave + aguda - 7) / 2)))
  const escala = [0, 2, 4, 5, 7].map((passo) => base + passo).filter((nota) => nota <= aguda)
  if (escala.length < 2) return []

  let grau = Math.min(escala.length - 1, Math.floor(sortear() * 3))
  const frase = [escala[grau]]
  const maiorSalto = tamanho > 3 ? 2 : 1
  while (frase.length < tamanho) {
    const vizinhos = escala.flatMap((_, i) => i !== grau && Math.abs(i - grau) <= maiorSalto ? [i] : [])
    grau = vizinhos[Math.floor(sortear() * vizinhos.length)]
    frase.push(escala[grau])
  }
  return frase
}
