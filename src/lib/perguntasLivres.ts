import type { DirecaoIntervalo, Pratica, PraticaNotas } from '../content/modelo'
import type { QualidadeAcorde } from './acordes'
import type { IdHabilidade } from './aprendizado'
import { alturasNaturais, nomeNotaMidi } from './entradaNotas'
import { gerarCoordenacao, gerarRitmo, niveisCoordenacao, niveisRitmo, type NivelCoordenacao, type NivelRitmo } from './gerarRitmo'
import { sorteador } from './variarEscolha'
import { cordasSoltas } from './violao'

/** As sete primeiras já existiam em Fundamentos e continuam com a mesma habilidade, então a prática livre conta para elas. */
export const intervalosDeOuvido: readonly { id: IdHabilidade; nome: string; semitons: number; graus: number }[] = [
  { id: 'ouvido.intervalo.2m', nome: 'Segunda menor', semitons: 1, graus: 1 },
  { id: 'ouvido.intervalo.2M', nome: 'Segunda maior', semitons: 2, graus: 1 },
  { id: 'ouvido.intervalo.3m', nome: 'Terça menor', semitons: 3, graus: 2 },
  { id: 'ouvido.intervalo.3M', nome: 'Terça maior', semitons: 4, graus: 2 },
  { id: 'ouvido.intervalo.4j', nome: 'Quarta justa', semitons: 5, graus: 3 },
  { id: 'ouvido.intervalo.4a', nome: 'Quarta aumentada', semitons: 6, graus: 3 },
  { id: 'ouvido.intervalo.5j', nome: 'Quinta justa', semitons: 7, graus: 4 },
  { id: 'ouvido.intervalo.6m', nome: 'Sexta menor', semitons: 8, graus: 5 },
  { id: 'ouvido.intervalo.6M', nome: 'Sexta maior', semitons: 9, graus: 5 },
  { id: 'ouvido.intervalo.7m', nome: 'Sétima menor', semitons: 10, graus: 6 },
  { id: 'ouvido.intervalo.7M', nome: 'Sétima maior', semitons: 11, graus: 6 },
  { id: 'ouvido.intervalo.8j', nome: 'Oitava justa', semitons: 12, graus: 7 },
]

export const gruposDeIntervalos: readonly { id: string; nome: string; semitons: readonly number[] }[] = [
  { id: 'distantes', nome: 'Terça menor, quinta e oitava', semitons: [3, 7, 12] },
  { id: 'tercas', nome: 'Terças maior e menor', semitons: [3, 4] },
  { id: 'segundas', nome: 'Segundas e terças', semitons: [1, 2, 3, 4] },
  { id: 'justos', nome: 'Quarta, quinta e oitava', semitons: [5, 7, 12] },
  { id: 'largos', nome: 'Sextas e sétimas', semitons: [8, 9, 10, 11] },
  { id: 'todos', nome: 'Os doze intervalos', semitons: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] },
]

export const direcoesDeIntervalo: readonly { id: DirecaoIntervalo; nome: string }[] = [
  { id: 'subindo', nome: 'Subindo' }, { id: 'descendo', nome: 'Descendo' }, { id: 'juntas', nome: 'Juntas' },
]

export function perguntarIntervalo(grupoId: string, direcao: DirecaoIntervalo, semente: number): Pratica {
  const grupo = gruposDeIntervalos.find(({ id }) => id === grupoId) ?? gruposDeIntervalos[0]
  const opcoes = intervalosDeOuvido.filter(({ semitons }) => grupo.semitons.includes(semitons))
  const { id, nome, semitons, graus } = opcoes[sorteador(semente)(0, opcoes.length - 1)]
  return {
    id: `livre-${semente}`, tipo: 'escolha', habilidade: id, pergunta: 'Qual é o intervalo?',
    variacao: { tipo: 'intervalo', semitons, graus, nome, direcao, opcoes: opcoes.map((opcao) => opcao.nome) },
  }
}

export const gruposDeAcordes: readonly { id: string; nome: string; habilidade: IdHabilidade; qualidades: readonly QualidadeAcorde[] }[] = [
  { id: 'triades', nome: 'Maior e menor', habilidade: 'ouvido.acorde', qualidades: ['maior', 'menor'] },
  { id: 'setimas', nome: 'Com sétima', habilidade: 'ouvido.acorde-setimas', qualidades: ['sete', 'seteMaior', 'menorSete'] },
  { id: 'suspensos', nome: 'Maior e suspensos', habilidade: 'ouvido.acorde-suspensos', qualidades: ['maior', 'sus2', 'sus4'] },
  { id: 'tensos', nome: 'Diminuto e aumentado', habilidade: 'ouvido.acorde-tensos', qualidades: ['maior', 'menor', 'diminuto', 'aumentado'] },
]

export function perguntarAcorde(grupoId: string, semente: number): Pratica {
  const { habilidade, qualidades } = gruposDeAcordes.find(({ id }) => id === grupoId) ?? gruposDeAcordes[0]
  return { id: `livre-${semente}`, tipo: 'escolha', habilidade, pergunta: 'Qual é o tipo do acorde?', variacao: { tipo: 'qualidade', qualidades } }
}

export type InstrumentoDeResposta = 'teclado' | 'violao'

/** Melodia original, por graus vizinhos com um salto de terça de vez em quando, dentro de dó maior. */
export function perguntarMelodia(tamanho: number, instrumento: InstrumentoDeResposta, semente: number): Pratica {
  const sortear = sorteador(semente)
  let grau = sortear(0, 4)
  const graus = [grau]
  while (graus.length < tamanho) {
    const salto = [-2, -1, -1, 1, 1, 2][sortear(0, 5)]
    const proximo = grau + salto
    grau = proximo < 0 || proximo > 7 ? grau - salto : proximo
    graus.push(grau)
  }
  const notas = graus.map((item) => 60 + alturasNaturais[item % 7] + 12 * Math.floor(item / 7))
  const timbre = instrumento === 'violao' ? 'corda' as const : 'piano' as const
  return {
    id: `livre-${semente}`, tipo: 'notas', habilidade: `ouvido.melodia-${tamanho}`, instrumento, resposta: notas,
    pergunta: `Ouça e toque a melodia. Ela começa em ${nomeNotaMidi(notas[0])}.`,
    exemplo: { rotulo: 'Ouvir a melodia', timbre, passos: notas.map((nota) => ({ notas: [nota] })) },
    explicacao: 'Cantar a melodia antes de procurar as notas ajuda a mão a saber para onde ir.',
  }
}

export const niveisLeitura: readonly { id: string; nome: string; habilidade: IdHabilidade; clave: 'sol' | 'fa'; notas: readonly number[]; instrumento: InstrumentoDeResposta }[] = [
  { id: 'sol-1', nome: 'Clave de sol, do dó ao sol', habilidade: 'leitura.sol-1', clave: 'sol', notas: [60, 62, 64, 65, 67], instrumento: 'teclado' },
  { id: 'sol-2', nome: 'Clave de sol, a pauta inteira', habilidade: 'leitura.sol-2', clave: 'sol', notas: [60, 62, 64, 65, 67, 69, 71, 72, 74, 76, 77], instrumento: 'teclado' },
  { id: 'sol-3', nome: 'Clave de sol, com sustenidos', habilidade: 'leitura.sol-3', clave: 'sol', notas: [61, 63, 66, 68, 70, 73, 75, 64, 67, 71], instrumento: 'teclado' },
  { id: 'fa-1', nome: 'Clave de fá, do dó ao sol', habilidade: 'leitura.fa-1', clave: 'fa', notas: [48, 50, 52, 53, 55], instrumento: 'teclado' },
  { id: 'fa-2', nome: 'Clave de fá, a pauta inteira', habilidade: 'leitura.fa-2', clave: 'fa', notas: [43, 45, 47, 48, 50, 52, 53, 55, 57, 59, 60], instrumento: 'teclado' },
  { id: 'violao-1', nome: 'Violão, três cordas agudas', habilidade: 'leitura.violao-1', clave: 'sol', notas: [55, 57, 59, 60, 62, 64, 65, 67], instrumento: 'violao' },
  { id: 'violao-2', nome: 'Violão, três cordas graves', habilidade: 'leitura.violao-2', clave: 'sol', notas: [40, 41, 43, 45, 47, 48, 50, 52, 53], instrumento: 'violao' },
]

export function perguntarLeitura(nivelId: string, semente: number): PraticaNotas {
  const { habilidade, clave, notas, instrumento } = niveisLeitura.find(({ id }) => id === nivelId) ?? niveisLeitura[0]
  const nota = notas[sorteador(semente)(0, notas.length - 1)]
  // O violão soa uma oitava abaixo do que está escrito.
  const escrita = instrumento === 'violao' ? nota + 12 : nota
  const corda = cordasSoltas.filter((solta) => solta <= nota).length - 1
  return {
    id: `livre-${semente}`, tipo: 'notas', habilidade, instrumento, clave, notaNaPauta: escrita, resposta: [nota],
    pergunta: 'Toque a nota escrita.',
    explicacao: instrumento === 'violao'
      ? `Uma posição possível é a ${6 - corda}ª corda ${nota === cordasSoltas[corda] ? 'solta' : `na casa ${nota - cordasSoltas[corda]}`}.`
      : 'Procure primeiro uma nota que você já reconhece na pauta e conte a partir dela.',
  }
}

export function perguntarRitmo(nivel: NivelRitmo, bpm: number, semente: number): Pratica {
  const { nome, partes } = niveisRitmo.find(({ id }) => id === nivel)!
  return {
    id: `livre-${semente}`, tipo: 'ritmo', habilidade: `ritmo.livre-${nivel}`, bpm, partes, acompanhar: true, pulso: gerarRitmo(nivel, semente),
    pergunta: nome, explicacao: 'Conte em voz alta enquanto toca. Quando fluir, experimente um andamento um pouco maior.',
  }
}

export function perguntarCoordenacao(nivel: NivelCoordenacao, bpm: number, semente: number): Pratica {
  const { nome, descricao } = niveisCoordenacao.find(({ id }) => id === nivel)!
  return {
    id: `livre-${semente}`, tipo: 'coordenacao', habilidade: `coordenacao.${nivel}`, bpm, ...gerarCoordenacao(nivel, semente),
    pergunta: `${nome}. ${descricao}`, explicacao: 'Se uma das mãos se perder, pratique cada uma sozinha e junte de novo mais devagar.',
  }
}

/** Nomes para o mapa de habilidades. Só aparece lá o que a pessoa já praticou. */
export const habilidadesLivres: readonly { id: IdHabilidade; nome: string }[] = [
  ...intervalosDeOuvido.map(({ id, nome }) => ({ id, nome })),
  ...gruposDeAcordes.map(({ habilidade, nome }) => ({ id: habilidade, nome: `Acordes: ${nome.toLocaleLowerCase('pt-BR')}` })),
  ...[3, 5, 7].map((tamanho) => ({ id: `ouvido.melodia-${tamanho}` as const, nome: `Tirar de ouvido ${tamanho} notas` })),
  ...niveisLeitura.map(({ habilidade, nome }) => ({ id: habilidade, nome: `Leitura: ${nome}` })),
  ...niveisRitmo.map(({ id, nome }) => ({ id: `ritmo.livre-${id}` as const, nome: `Ritmo: ${nome.toLocaleLowerCase('pt-BR')}` })),
  ...niveisCoordenacao.map(({ id, nome }) => ({ id: `coordenacao.${id}` as const, nome: `Mãos: ${nome.toLocaleLowerCase('pt-BR')}` })),
]

