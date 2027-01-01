import { habilidadesFundamentos, licoesFundamentos } from './fundamentos'
import { habilidadesTeclado, licoesTeclado } from './licoes-teclado'
import { habilidadesTeoria, licoesCriacao, licoesHarmonia, licoesRitmoEEscalas } from './licoes-teoria'
import { habilidadesViolao, licoesViolao } from './licoes-violao'
import type { Habilidade, Licao } from './modelo'

export interface Percurso {
  id: 'teoria' | 'teclado' | 'violao'
  nome: string
  descricao: string
  habilidades: readonly Habilidade[]
  modulos: readonly { nome: string; licoes: readonly Licao[] }[]
}

/** Cada percurso começa do zero e pode ser seguido sozinho. As lições de Fundamentos mantêm os identificadores originais. */
export const percursos: readonly Percurso[] = [
  {
    id: 'teoria', nome: 'Teoria musical', descricao: 'Ouvir, ler e entender como a música se organiza.',
    habilidades: [...habilidadesFundamentos, ...habilidadesTeoria],
    modulos: [
      { nome: 'Fundamentos', licoes: licoesFundamentos },
      { nome: 'Ritmo e escalas', licoes: licoesRitmoEEscalas },
      { nome: 'Harmonia', licoes: licoesHarmonia },
      { nome: 'Composição', licoes: licoesCriacao },
    ],
  },
  {
    id: 'teclado', nome: 'Teclado', descricao: 'Da posição da mão ao acompanhamento com as duas mãos.',
    habilidades: habilidadesTeclado,
    modulos: [
      { nome: 'Primeiros gestos', licoes: licoesTeclado.slice(0, 2) },
      { nome: 'Duas mãos', licoes: licoesTeclado.slice(2, 4) },
      { nome: 'Acordes e acompanhamento', licoes: licoesTeclado.slice(4, 6) },
      { nome: 'Criar', licoes: licoesTeclado.slice(6) },
    ],
  },
  {
    id: 'violao', nome: 'Violão', descricao: 'Cordas, acordes, batida e dedilhado, com o violão no colo.',
    habilidades: habilidadesViolao,
    modulos: [
      { nome: 'Conhecer o instrumento', licoes: licoesViolao.slice(0, 2) },
      { nome: 'Acordes e batida', licoes: licoesViolao.slice(2, 5) },
      { nome: 'Dedilhado e pestana', licoes: licoesViolao.slice(5, 7) },
      { nome: 'Criar', licoes: licoesViolao.slice(7) },
    ],
  },
]

export const licoesDoPercurso = ({ modulos }: Percurso): Licao[] => modulos.flatMap(({ licoes }) => licoes)
export const todasAsLicoes: readonly Licao[] = percursos.flatMap(licoesDoPercurso)
export const todasAsHabilidades: readonly Habilidade[] = percursos.flatMap(({ habilidades }) => habilidades)

/** Com os percursos desligados, o Estudo volta a mostrar só Fundamentos. */
export const licoesAtivas = (comPercursos: boolean): readonly Licao[] => comPercursos ? todasAsLicoes : licoesFundamentos
