import { habilidadesIntervalos, licoesIntervalos } from './licoes-intervalos'
import { licoesFinais } from './licoes-acordes'
import { licoesIniciais } from './licoes-iniciais'
import type { Habilidade, Licao } from './modelo'

export const habilidadesFundamentos: readonly Habilidade[] = [
  { id: 'teoria.notas', nome: 'Altura e nomes das notas' },
  { id: 'teoria.pauta', nome: 'Leitura na clave de sol' },
  { id: 'ritmo.pulso', nome: 'Pulso e ritmo' },
  { id: 'teoria.semitons', nome: 'Tons e semitons' },
  { id: 'ouvido.intervalo', nome: 'Intervalos de ouvido' },
  { id: 'teoria.escala-maior', nome: 'Escala maior' },
  { id: 'ouvido.acorde', nome: 'Acordes maiores e menores' },
  { id: 'ouvido.escuta-guiada', nome: 'Escuta guiada' },
  ...habilidadesIntervalos,
]

export const licoesFundamentos: readonly Licao[] = [...licoesIniciais, ...licoesIntervalos, ...licoesFinais]
