import type { QualidadeAcorde } from '../lib/acordes'
import type { IdHabilidade } from '../lib/aprendizado'
import type { FormaViolao } from '../lib/violao'

export interface Habilidade {
  id: IdHabilidade
  nome: string
}

export interface ExemploSonoro {
  rotulo: string
  passos: readonly {
    notas: readonly number[]
    tempo?: number
    duracao?: number
  }[]
  timbre?: 'piano' | 'corda'
}

export type Clave = 'sol' | 'fa'

export interface PaginaLicao {
  titulo: string
  texto: string
  /** Posições de violão desenhadas junto do texto. */
  formas?: readonly { cifra: string; forma: FormaViolao }[]
  exemplos?: readonly ExemploSonoro[]
}

interface PraticaBase {
  id: string
  habilidade: IdHabilidade
  pergunta: string
  explicacao: string
  depoisDe?: readonly IdHabilidade[]
  /** Nota desenhada na pauta. No violão, a escrita fica uma oitava acima do som. */
  notaNaPauta?: number
  clave?: Clave
  diagrama?: FormaViolao
}

export interface EscolhaPreparada extends PraticaBase {
  tipo: 'escolha'
  opcoes: readonly string[]
  resposta: string
  exemplo?: ExemploSonoro
  respostaSonora?: ExemploSonoro
}

/** Sem direção definida, o intervalo sobe até ser dominado e depois varia. */
export type DirecaoIntervalo = 'subindo' | 'descendo' | 'juntas'

type VariacaoEscolha =
  | { tipo: 'altura' | 'tom-semitom' | 'acorde' }
  | { tipo: 'intervalo'; semitons: number; graus: number; nome: string; opcoes: readonly string[]; direcao?: DirecaoIntervalo }
  | { tipo: 'qualidade'; qualidades: readonly QualidadeAcorde[] }

export type PraticaEscolha = EscolhaPreparada | (Omit<PraticaBase, 'explicacao'> & {
  tipo: 'escolha'
  variacao: VariacaoEscolha
})

export interface PraticaNotas extends PraticaBase {
  tipo: 'notas'
  resposta: readonly number[]
  exemplo?: ExemploSonoro
  /** Onde a pessoa toca quando não usa MIDI ou microfone. O padrão é o teclado. */
  instrumento?: 'teclado' | 'violao'
}

export interface PraticaRitmo extends PraticaBase {
  tipo: 'ritmo'
  bpm: number
  pulso: readonly number[]
  acompanhar: boolean
  /** Partes de cada batida mostradas na grade. */
  partes?: number
  /** Direção da mão em cada ataque, para batidas de violão. */
  movimentos?: readonly ('baixo' | 'cima')[]
  /** Acordes que trocam durante o padrão. */
  acordes?: readonly { pulso: number; cifra: string }[]
}

export interface PraticaCoordenacao extends PraticaBase {
  tipo: 'coordenacao'
  bpm: number
  direita: readonly number[]
  esquerda: readonly number[]
}

/** Atividade feita no instrumento, longe da tela, com o que observar em cada passo. */
export interface PraticaRoteiro extends PraticaBase {
  tipo: 'roteiro'
  passos: readonly string[]
  atalhos?: readonly Atalho[]
}

export interface Atalho {
  rotulo: string
  destino: `#${string}`
}

export interface PraticaAcorde extends PraticaBase {
  tipo: 'acorde'
  resposta: readonly [number, number, number]
  qualidade: 'maior' | 'menor'
}

export interface PraticaEscuta extends PraticaBase {
  tipo: 'escuta'
  passos: readonly string[]
}

export type Pratica = PraticaEscolha | PraticaNotas | PraticaRitmo | PraticaAcorde | PraticaEscuta | PraticaCoordenacao | PraticaRoteiro

export interface Licao {
  id: string
  titulo: string
  habilidade: IdHabilidade
  paginas: readonly PaginaLicao[]
  praticas: readonly Pratica[]
  /** Lugares para continuar com variação depois da lição. */
  continuar?: readonly Atalho[]
}
