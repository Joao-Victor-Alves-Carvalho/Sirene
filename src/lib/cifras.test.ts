import { describe, expect, it } from 'vitest'
import { ehLinhaDeCifra, prepararTexto, transporAcorde, transporLinha } from './cifras'

describe('Cifras do Caderno', () => {
  it('transpõe fundamental e baixo e preserva a qualidade', () => {
    expect(transporAcorde('C', 2)).toBe('D')
    expect(transporAcorde('F#m7(b5)', 1)).toBe('Gm7(b5)')
    expect(transporAcorde('D/F#', -2)).toBe('C/E')
    expect(transporAcorde('Bb7M', -1)).toBe('A7M')
    expect(transporAcorde('Am', 1, true)).toBe('Bbm')
    expect(transporAcorde('B', 1)).toBe('C')
    expect(transporAcorde('Cb', 1)).toBe('C')
    expect(transporAcorde('Cmaj7', 5)).toBe('Fmaj7')
    expect(transporAcorde('Gsus4', 2)).toBe('Asus4')
  })

  it('separa cifra de letra', () => {
    expect(ehLinhaDeCifra('C   G/B  Am7   F7M')).toBe(true)
    expect(ehLinhaDeCifra('| Dm7 | G7 | C | %')).toBe(true)
    expect(ehLinhaDeCifra('A casa')).toBe(false)
    expect(ehLinhaDeCifra('E agora')).toBe(false)
    expect(ehLinhaDeCifra('')).toBe(false)
    expect(ehLinhaDeCifra('| | -')).toBe(false)
  })

  it('mantém os acordes na mesma coluna e afasta os que encostariam', () => {
    expect(transporLinha('C    G    Am', 1)).toBe('C#   G#   A#m')
    expect(transporLinha('C D E', 1)).toBe('C# D# F')
    expect(transporLinha('  C', 12)).toBe('  C')
    expect(prepararTexto('C\nlá lá lá', 2)).toEqual([{ texto: 'D', cifra: true }, { texto: 'lá lá lá', cifra: false }])
  })
})
