import type { IdHabilidade } from '../lib/aprendizado'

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
}

export interface PaginaLicao {
  titulo: string
  texto: string
  exemplos?: readonly ExemploSonoro[]
}

interface PraticaBase {
  id: string
  habilidade: IdHabilidade
  pergunta: string
  explicacao: string
  depoisDe?: readonly IdHabilidade[]
}

export interface EscolhaPreparada extends PraticaBase {
  tipo: 'escolha'
  opcoes: readonly string[]
  resposta: string
  exemplo?: ExemploSonoro
  respostaSonora?: ExemploSonoro
  notaNaPauta?: number
}

type VariacaoEscolha =
  | { tipo: 'altura' | 'tom-semitom' | 'acorde' }
  | { tipo: 'intervalo'; semitons: number; graus: number; nome: string; opcoes: readonly string[] }

export type PraticaEscolha = EscolhaPreparada | (Omit<PraticaBase, 'explicacao'> & {
  tipo: 'escolha'
  variacao: VariacaoEscolha
})

export interface PraticaNotas extends PraticaBase {
  tipo: 'notas'
  resposta: readonly number[]
  exemplo?: ExemploSonoro
  notaNaPauta?: number
}

export interface PraticaRitmo extends PraticaBase {
  tipo: 'ritmo'
  bpm: number
  pulso: readonly number[]
  acompanhar: boolean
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

export type Pratica = PraticaEscolha | PraticaNotas | PraticaRitmo | PraticaAcorde | PraticaEscuta

export interface Licao {
  id: string
  titulo: string
  habilidade: IdHabilidade
  paginas: readonly PaginaLicao[]
  praticas: readonly Pratica[]
}
