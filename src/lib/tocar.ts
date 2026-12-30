import type { EventoNota } from './entradaNotas'
import type { MaoPratica } from './aprendizado'

export type ModoTocar = 'espera' | 'tempo'
export type MaoNota = Exclude<MaoPratica, 'juntas'>

export interface NotaTocar {
  nota: number
  pulso: number
  duracao: number
  mao: MaoNota
}

export interface AtaqueTocar {
  pulso: number
  notas: readonly NotaTocar[]
}

export interface EstadoTocar {
  pulso: number
  indice: number
  comAjuda: boolean
}

export const TOLERANCIA_ACORDE = 160

export function ataquesDaMao(notas: readonly NotaTocar[], mao: MaoPratica): AtaqueTocar[] {
  const porPulso = new Map<number, NotaTocar[]>()
  for (const nota of notas) {
    if (mao === 'juntas' || nota.mao === mao) {
      const grupo = porPulso.get(nota.pulso) ?? []
      grupo.push(nota)
      porPulso.set(nota.pulso, grupo)
    }
  }
  return [...porPulso].sort(([a], [b]) => a - b).map(([pulso, grupo]) => ({ pulso, notas: grupo }))
}

export function avancarTocar(
  estado: EstadoTocar, ataques: readonly AtaqueTocar[], pulso: number, modo: ModoTocar, tolerancia: number,
): EstadoTocar {
  if (estado.indice >= ataques.length) return estado

  const proposta = Math.max(estado.pulso, pulso)
  if (modo === 'espera') {
    const seguinte = Math.min(proposta, ataques[estado.indice].pulso)
    return seguinte === estado.pulso ? estado : { ...estado, pulso: seguinte }
  }

  let indice = estado.indice
  while (indice < ataques.length && proposta > ataques[indice].pulso + tolerancia) indice += 1
  return { pulso: proposta, indice, comAjuda: estado.comAjuda || indice > estado.indice }
}

export function acertouAcorde(esperadas: readonly number[], pressionadas: readonly EventoNota[], evento: EventoNota): boolean {
  const instantes = new Map<number, number>()
  for (const ativa of pressionadas) {
    if (ativa.fonte === evento.fonte && esperadas.includes(ativa.nota) &&
        ativa.instante >= evento.instante - TOLERANCIA_ACORDE && ativa.instante <= evento.instante) {
      instantes.set(ativa.nota, ativa.instante)
    }
  }
  return esperadas.every((nota) => instantes.has(nota))
}

export function responderTocar(
  estado: EstadoTocar, ataques: readonly AtaqueTocar[], modo: ModoTocar, tolerancia: number,
  evento: EventoNota, pressionadas: readonly EventoNota[],
): { estado: EstadoTocar; retorno: 'acerto' | 'ajuste' | 'aguarde' } {
  const alvo = ataques[estado.indice]
  if (!alvo || evento.tipo !== 'pressionar' ||
      (modo === 'espera' ? estado.pulso < alvo.pulso : Math.abs(estado.pulso - alvo.pulso) > tolerancia)) {
    return { estado, retorno: 'aguarde' }
  }

  const esperadas = [...new Set(alvo.notas.map(({ nota }) => nota))]
  if (!esperadas.includes(evento.nota)) return { estado: { ...estado, comAjuda: true }, retorno: 'ajuste' }
  if (!acertouAcorde(esperadas, pressionadas, evento)) return { estado, retorno: 'aguarde' }
  return { estado: { ...estado, indice: estado.indice + 1 }, retorno: 'acerto' }
}

export function posicaoNaCascata(alvo: number, pulso: number, altura: number, horizonte: number): number {
  return altura - (alvo - pulso) * altura / horizonte
}

const pretas = new Set([1, 3, 6, 8, 10])

/** Em telas largas, `brancasMinimas` completa o teclado em volta do trecho para as teclas não ficarem enormes. */
export function teclasDoTrecho(notas: readonly number[], brancasMinimas = 0) {
  if (!notas.length) return { largura: 0, teclas: [] }

  let grave = Math.min(...notas)
  let aguda = Math.max(...notas)
  const branca = (nota: number) => !pretas.has(nota % 12)
  let brancas = 0
  for (let nota = grave; nota <= aguda; nota++) brancas += Number(branca(nota))
  for (let paraCima = true; brancas < brancasMinimas && aguda - grave < 87; paraCima = !paraCima) {
    if (paraCima ? aguda < 108 : grave <= 21) do aguda += 1; while (!branca(aguda))
    else do grave -= 1; while (!branca(grave))
    brancas += 1
  }
  let borda = 0
  const teclas = Array.from({ length: aguda - grave + 1 }, (_, indice) => {
    const nota = grave + indice
    const preta = pretas.has(nota % 12)
    const largura = preta ? 24 : 30
    const x = preta ? borda - largura / 2 : borda
    if (!preta) borda += largura
    return { nota, preta, x, largura }
  })
  const esquerda = teclas[0].x
  const direita = Math.max(...teclas.map(({ x, largura }) => x + largura))
  return { largura: direita - esquerda, teclas: teclas.map((tecla) => ({ ...tecla, x: tecla.x - esquerda })) }
}
