import { describe, expect, it } from 'vitest'
import { licoesFundamentos } from '../content/fundamentos'
import type { PraticaEscolha } from '../content/modelo'
import { reconhecerAcorde } from './entradaNotas'
import { prepararEscolha } from './variarEscolha'

const praticas = licoesFundamentos.flatMap(({ praticas }) => praticas.filter(
  (pratica): pratica is PraticaEscolha => pratica.tipo === 'escolha',
))
const sementes = Array.from({ length: 48 }, (_, i) => i)

function achar(id: string) {
  const pratica = praticas.find((item) => item.id === id)
  if (!pratica) throw new Error(`Prática ausente: ${id}`)
  return pratica
}

describe('Geração de práticas de escolha', () => {
  it.each(praticas)('reproduz a semente e varia a posição correta em $id', (pratica) => {
    const geradas = sementes.map((semente) => prepararEscolha(pratica, semente))
    expect(prepararEscolha(pratica, 0)).toEqual(geradas[0])
    for (const { resposta, opcoes } of geradas) expect(opcoes).toContain(resposta)
    expect(new Set(geradas.map(({ resposta, opcoes }) => opcoes.indexOf(resposta))).size).toBe(geradas[0].opcoes.length)
  })

  it('varia alturas, a ordem das notas e o par que contém um tom', () => {
    const alturas = sementes.map((s) => prepararEscolha(achar('som-grave-agudo'), s))
    const tons = sementes.map((s) => prepararEscolha(achar('semitom-ouvir-um-tom'), s))
    for (const questao of alturas) {
      const notas = questao.exemplo!.passos.flatMap(({ notas }) => notas)
      const posicao = questao.resposta === 'O primeiro' ? 0 : 1
      expect(notas[posicao]).toBe(Math.max(...notas))
      expect(questao.respostaSonora!.passos[0].notas).toEqual([notas[posicao]])
    }
    for (const questao of tons) {
      const notas = questao.exemplo!.passos.flatMap(({ notas }) => notas)
      const inicio = questao.resposta === 'O primeiro par' ? 0 : 2
      expect(notas[inicio + 1] - notas[inicio]).toBe(2)
      expect(notas[3 - inicio] - notas[2 - inicio]).toBe(1)
      expect(questao.respostaSonora!.passos.flatMap(({ notas }) => notas)).toEqual(notas.slice(inicio, inicio + 2))
    }
    for (const grupo of [alturas, tons]) {
      expect(new Set(grupo.map((q) => q.resposta)).size).toBe(2)
      expect(new Set(grupo.map((q) => q.exemplo!.passos[0].notas[0])).size).toBeGreaterThan(6)
    }
  })

  it('mantém intervalos ascendentes no início e inclui descendentes e harmônicos após domínio', () => {
    const pratica = achar('ouvido.intervalo.3m')
    const modos = new Set()
    for (const semente of sementes) {
      const inicial = prepararEscolha(pratica, semente).exemplo!.passos.flatMap(({ notas }) => notas)
      expect(inicial[1] - inicial[0]).toBe(3)
      const questao = prepararEscolha(pratica, semente, true)
      const passos = questao.exemplo!.passos
      const [primeira, segunda] = passos.flatMap(({ notas }) => notas)
      expect(Math.abs(segunda - primeira)).toBe(3)
      expect(Math.min(primeira, segunda)).toBeGreaterThanOrEqual(48)
      expect(Math.max(primeira, segunda)).toBeLessThanOrEqual(72)
      expect(questao.respostaSonora!.passos).toEqual(passos)
      modos.add(passos.length === 1 ? 'harmônico' : Math.sign(segunda - primeira))
    }
    expect(modos).toEqual(new Set(['harmônico', -1, 1]))
  })

  it('varia fundamental e qualidade e explica a terça com o nome da nota correto', () => {
    const questoes = sementes.map((s) => prepararEscolha(achar('acorde-ouvir-menor'), s))
    const fundamentais = new Set()
    const qualidades = new Set()
    for (const questao of questoes) {
      const notas = questao.exemplo!.passos[0].notas
      fundamentais.add(notas[0] % 12)
      qualidades.add(questao.resposta)
      expect(reconhecerAcorde(notas)?.qualidade).toBe(questao.resposta.toLowerCase())
      expect(questao.respostaSonora!.passos).toEqual(questao.exemplo!.passos)
    }
    expect(fundamentais.size).toBe(7)
    expect(qualidades.size).toBe(2)
    expect(questoes.some((questao) => questao.explicacao === 'Você ouviu fá menor: fá, lá bemol e dó.')).toBe(true)
  })
})
