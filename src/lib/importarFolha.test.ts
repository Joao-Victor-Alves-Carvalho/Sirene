import { describe, expect, it } from 'vitest'
import { prepararTexto } from './cifras'
import { lerFolha } from './importarFolha'

describe('Folhas importadas para o Caderno', () => {
  it('mantém o texto comum e usa o nome do arquivo', () => {
    expect(lerFolha('Minha ideia.txt', '\uFEFFC   G\r\nlá lá lá [bis]\r\n')).toEqual({ titulo: 'Minha ideia', texto: 'C   G\nlá lá lá [bis]' })
  })

  it('põe os acordes do ChordPro acima da sílaba, prontos para transpor', () => {
    const { titulo, texto } = lerFolha('x.cho', '{title: Manhã de teste}\n{key: C}\n# nota\n{soc}\n[C]Vento no [Am7]quintal\n[F][G]\n{eoc}')
    expect(titulo).toBe('Manhã de teste')
    expect(texto.split('\n')).toEqual(['Tom: C', 'Refrão', 'C        Am7', 'Vento no quintal', 'F G'])
    expect(prepararTexto(texto, 2)[2]).toEqual({ texto: 'D        Bm7', cifra: true })
  })

  it('afasta acordes que cairiam um sobre o outro', () => {
    expect(lerFolha('x.pro', '[Am7]a[D7]b').texto).toBe('Am7 D7\na   b')
  })

  it('recusa arquivo vazio, binário ou enorme', () => {
    expect(() => lerFolha('a.txt', ' \n')).toThrow()
    expect(() => lerFolha('a.txt', 'a\0b')).toThrow()
    expect(() => lerFolha('a.txt', 'a'.repeat(200_001))).toThrow()
  })
})
