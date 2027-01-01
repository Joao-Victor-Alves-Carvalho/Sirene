import { compassos, limitarAndamento } from './metronomo'

export const ferramentasPratica = [
  { id: 'metronomo', nome: 'Metrônomo', grupo: 'Tempo', resumo: 'Compassos, subdivisões e silêncio.' },
  { id: 'ritmo', nome: 'Ritmo', grupo: 'Tempo', resumo: 'Um compasso novo a cada vez.' },
  { id: 'coordenacao', nome: 'Duas mãos', grupo: 'Tempo', resumo: 'Padrões para mãos independentes.' },
  { id: 'ouvido', nome: 'Ouvido', grupo: 'Ouvir e ler', resumo: 'Intervalos, acordes e melodias.' },
  { id: 'leitura', nome: 'Leitura', grupo: 'Ouvir e ler', resumo: 'Claves de sol e fá, com som.' },
  { id: 'acordes', nome: 'Acordes', grupo: 'No instrumento', resumo: 'Posições no teclado e no violão.' },
  { id: 'afinador', nome: 'Afinar violão', grupo: 'No instrumento', resumo: 'Corda por corda.' },
  { id: 'improviso', nome: 'Improviso', grupo: 'No instrumento', resumo: 'Uma base para criar por cima.' },
] as const

export type FerramentaPratica = typeof ferramentasPratica[number]['id']

/** Lê o endereço de uma ferramenta, como `metronomo-50-6x8`, que abre a 50 bpm em 6/8. */
export function lerFerramenta(destino: string | undefined): { id: FerramentaPratica; bpm?: number; compasso?: string } | undefined {
  const [nome, andamento, divisao] = (destino ?? '').split('-')
  const ferramenta = ferramentasPratica.find(({ id }) => id === nome)
  if (!ferramenta) return
  const compasso = compassos.find(({ id }) => id === divisao?.replace('x', '/'))?.id
  return {
    id: ferramenta.id,
    ...(/^\d{2,3}$/.test(andamento ?? '') && { bpm: limitarAndamento(Number(andamento)) }),
    ...(compasso && { compasso }),
  }
}
