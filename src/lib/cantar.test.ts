import { describe, expect, it } from 'vitest'
import { repertorioTocar } from '../content/repertorioTocar'
import {
  avaliarNoTempo, cantouComSeguranca, desvioDaNota, escutaInicial, escutarNota, faixasIniciais, gerarEco, habilidadeDeCanto,
  melodiaDoTrecho, TAMANHOS_ECO, temMelodiaCantavel, tomDoTrecho, transposicaoParaVoz, type EstadoEscuta,
} from './cantar'
import { frequenciaMidi } from './sintese'

const tom = (nota: number, cents = 0) => frequenciaMidi(nota) * 2 ** (cents / 1200)
const cantar = (estado: EstadoEscuta, notas: { nota: number }[], frequencia: number | undefined, vezes: number) => {
  let atual = estado
  for (let i = 0; i < vezes; i++) atual = escutarNota(atual, notas, frequencia, 45, 250)
  return atual
}

describe('Melodias para a voz', () => {
  it('extrai uma nota por vez, começa no zero e não sobrepõe durações', () => {
    expect(melodiaDoTrecho([
      { nota: 48, pulso: 0, duracao: 4, mao: 'esquerda' },
      { nota: 60, pulso: 1, duracao: 2, mao: 'direita' },
      { nota: 64, pulso: 1, duracao: 2, mao: 'direita' },
      { nota: 62, pulso: 2, duracao: 1, mao: 'direita' },
    ])).toEqual([{ nota: 64, pulso: 0, duracao: 1 }, { nota: 62, pulso: 1, duracao: 1 }])
  })

  it('centraliza a melodia e nunca passa da faixa confortável', () => {
    expect(transposicaoParaVoz([{ nota: 60 }, { nota: 67 }], { grave: 48, aguda: 59 })).toBe(-10)
    expect(transposicaoParaVoz([{ nota: 60 }, { nota: 67 }], { grave: 50, aguda: 57 })).toBe(-10)
    expect(transposicaoParaVoz([{ nota: 60 }, { nota: 67 }], { grave: 50, aguda: 56 })).toBeUndefined()
  })

  it('oferece todos os trechos cantáveis nas três faixas iniciais', () => {
    const musicas = repertorioTocar.filter(temMelodiaCantavel)
    expect(musicas).toHaveLength(5)
    for (const { faixa } of Object.values(faixasIniciais)) {
      for (const { trechos } of musicas) {
        for (const trecho of trechos) {
          const semitons = tomDoTrecho(trechos, trecho, faixa)
          expect(semitons, trecho.habilidade).toBeDefined()
          for (const { nota } of melodiaDoTrecho(trecho.notas)) {
            expect(nota + semitons!).toBeGreaterThanOrEqual(faixa.grave)
            expect(nota + semitons!).toBeLessThanOrEqual(faixa.aguda)
          }
        }
      }
    }
  })

  it('separa o canto de memória do canto com as notas à vista', () => {
    expect(habilidadeDeCanto('tocar.ode-alegria.frase-1')).toBe('cantar.ode-alegria.frase-1')
    expect(habilidadeDeCanto('tocar.ode-alegria.frase-1', true)).toBe('cantar.ode-alegria.frase-1.memoria')
  })
})

describe('Escuta da voz', () => {
  const notas = [{ nota: 60 }, { nota: 62 }]

  it('mede o desvio na oitava mais próxima', () => {
    expect(desvioDaNota(tom(48, 20), 60)).toBeCloseTo(20)
    expect(desvioDaNota(tom(72, -30), 60)).toBeCloseTo(-30)
  })

  it('avança com a voz firme e aceita pausa para respirar', () => {
    const meio = cantar(escutaInicial, notas, tom(60, 30), 3)
    expect(meio.indice).toBe(0)
    expect(cantar(cantar(meio, notas, undefined, 10), notas, tom(60), 3).indice).toBe(1)
  })

  it('não avança com uma passagem rápida nem com nota vizinha', () => {
    expect(cantar(escutaInicial, notas, tom(60), 2).indice).toBe(0)
    expect(cantar(escutaInicial, notas, tom(61), 40).indice).toBe(0)
  })

  it('conta uma troca por nota sustentada, sem contar a nota anterior', () => {
    expect(cantar(escutaInicial, notas, tom(65), 40).trocas).toBe(1)
    const segunda = cantar(escutaInicial, notas, tom(60), 6)
    expect(segunda.indice).toBe(1)
    expect(cantar(segunda, notas, tom(60), 40).trocas).toBe(0)
    expect(cantar(escutaInicial, notas, tom(65), 4).trocas).toBe(0)
  })

  it('avalia cada nota no tempo pela maior parte dela', () => {
    const melodia = [60, 62, 64, 65].map((nota, pulso) => ({ nota, pulso, duracao: 1 }))
    const cantado = [tom(60, 10), tom(62, -80), tom(64, 90), undefined]
    const amostras = Array.from({ length: 80 }, (_, i) => ({ pulso: i / 20, frequencia: cantado[Math.floor(i / 20)] }))
    // O começo de cada nota ainda traz a altura anterior.
    amostras[20].frequencia = tom(60)
    const retornos = avaliarNoTempo(amostras, melodia)
    expect(retornos).toEqual(['centro', 'abaixo', 'acima', 'pouco-som'])
    expect(cantouComSeguranca(retornos)).toBe(false)
    expect(cantouComSeguranca(['centro', 'centro', 'centro', 'centro', 'abaixo'])).toBe(true)
    expect(cantouComSeguranca([])).toBe(false)
  })
})

describe('Frases do Eco', () => {
  it('ficam na faixa, no tamanho pedido e sem repetir a nota seguinte', () => {
    for (const faixa of [{ grave: 50, aguda: 67 }, { grave: 60, aguda: 63 }]) {
      for (const tamanho of TAMANHOS_ECO) {
        for (let i = 0; i < 40; i++) {
          let passo = i
          const frase = gerarEco(tamanho, faixa, () => (passo = (passo * 73 + 41) % 997) / 997)
          expect(frase).toHaveLength(tamanho)
          expect(frase.every((nota, j) => nota >= faixa.grave && nota <= faixa.aguda && nota !== frase[j + 1])).toBe(true)
        }
      }
    }
    expect(gerarEco(2, { grave: 60, aguda: 60 })).toEqual([])
  })
})
