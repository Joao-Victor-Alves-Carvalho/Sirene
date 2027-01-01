import { sorteador } from './variarEscolha'

/** Ataques possíveis dentro de uma batida, em frações do pulso. Lista vazia é pausa. */
const celulas = {
  batida: [0], pausa: [], duas: [0, 1 / 2], contratempo: [1 / 2], tres: [0, 1 / 3, 2 / 3],
  quatro: [0, 1 / 4, 1 / 2, 3 / 4], longaCurtas: [0, 1 / 2, 3 / 4], curtasLonga: [0, 1 / 4, 1 / 2], pontuada: [0, 3 / 4],
} as const

export const niveisRitmo = [
  { id: 'pulso', nome: 'Batidas e pausas', partes: 1, celulas: ['batida', 'batida', 'pausa'] },
  { id: 'colcheias', nome: 'Colcheias', partes: 2, celulas: ['batida', 'duas', 'duas', 'pausa'] },
  { id: 'contratempo', nome: 'Contratempo', partes: 2, celulas: ['batida', 'duas', 'contratempo', 'contratempo'] },
  { id: 'tercinas', nome: 'Tercinas', partes: 3, celulas: ['batida', 'tres', 'tres', 'pausa'] },
  { id: 'semicolcheias', nome: 'Semicolcheias', partes: 4, celulas: ['batida', 'duas', 'quatro', 'longaCurtas', 'curtasLonga', 'pontuada'] },
] as const

export type NivelRitmo = typeof niveisRitmo[number]['id']

/** Um compasso novo de cada vez. Começa sempre no primeiro tempo e traz ao menos um elemento do nível. */
export function gerarRitmo(nivel: NivelRitmo, semente: number, batidas = 4): number[] {
  const sortear = sorteador(semente)
  const opcoes = niveisRitmo.find(({ id }) => id === nivel)!.celulas
  const propria = nivel === 'pulso' ? 'pausa' : opcoes.find((celula) => celula !== 'batida' && (nivel !== 'contratempo' || celula === 'contratempo') && (nivel !== 'semicolcheias' || celula !== 'duas'))!
  const escolhidas = Array.from({ length: batidas }, () => opcoes[sortear(0, opcoes.length - 1)])
  if (!escolhidas.slice(1).some((celula) => nivel === 'semicolcheias' ? celulas[celula].some((parte) => parte % 0.5 !== 0) : celula === propria)) {
    escolhidas[sortear(1, batidas - 1)] = propria
  }
  if (celulas[escolhidas[0]][0] !== 0) escolhidas[0] = 'batida'
  const ataques = escolhidas.flatMap((celula, batida) => celulas[celula].map((parte) => batida + parte))
  return ataques.length >= 3 ? ataques : [0, ...Array.from({ length: batidas - 1 }, (_, i) => i + 1).filter((batida) => batida !== 2)]
}

export interface PadraoDuasMaos {
  direita: readonly number[]
  esquerda: readonly number[]
}

export const niveisCoordenacao = [
  { id: 'juntas', nome: 'Juntas', descricao: 'As duas mãos no mesmo instante.' },
  { id: 'alternadas', nome: 'Alternadas', descricao: 'Uma mão responde à outra.' },
  { id: 'baixo', nome: 'Baixo sustentado', descricao: 'A esquerda segura a base e a direita anda.' },
  { id: 'colcheias', nome: 'Dois para um', descricao: 'Uma mão marca o pulso e a outra divide em dois.' },
  { id: 'contratempo', nome: 'Contratempo', descricao: 'A direita entra entre as batidas da esquerda.' },
  { id: 'tres-dois', nome: 'Três contra dois', descricao: 'Três toques de uma mão no tempo de dois da outra.' },
] as const

export type NivelCoordenacao = typeof niveisCoordenacao[number]['id']

const padroes: Record<NivelCoordenacao, readonly PadraoDuasMaos[]> = {
  juntas: [
    { direita: [0, 1, 2, 3], esquerda: [0, 1, 2, 3] },
    { direita: [0, 2, 3], esquerda: [0, 2, 3] },
    { direita: [0, 1, 3], esquerda: [0, 1, 3] },
  ],
  alternadas: [
    { direita: [1, 3], esquerda: [0, 2] },
    { direita: [0, 2], esquerda: [1, 3] },
    { direita: [2, 3], esquerda: [0, 1] },
  ],
  baixo: [
    { direita: [0, 1, 2, 3], esquerda: [0] },
    { direita: [0, 1, 2, 3], esquerda: [0, 2] },
    { direita: [0, 1, 3], esquerda: [0, 2] },
  ],
  colcheias: [
    { direita: [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5], esquerda: [0, 1, 2, 3] },
    { direita: [0, 1, 2, 3], esquerda: [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5] },
    { direita: [0, 1, 1.5, 2, 3, 3.5], esquerda: [0, 1, 2, 3] },
  ],
  contratempo: [
    { direita: [0.5, 1.5, 2.5, 3.5], esquerda: [0, 1, 2, 3] },
    { direita: [0, 1.5, 3], esquerda: [0, 2] },
    { direita: [0.5, 1, 2.5, 3], esquerda: [0, 2] },
  ],
  'tres-dois': [
    { direita: [0, 2 / 3, 4 / 3, 2, 8 / 3, 10 / 3], esquerda: [0, 1, 2, 3] },
    { direita: [0, 1, 2, 3], esquerda: [0, 2 / 3, 4 / 3, 2, 8 / 3, 10 / 3] },
  ],
}

export function gerarCoordenacao(nivel: NivelCoordenacao, semente: number): PadraoDuasMaos {
  const opcoes = padroes[nivel]
  return opcoes[sorteador(semente)(0, opcoes.length - 1)]
}
