const sustenidos = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']
const bemois = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B']
const naturais: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }

// Fundamental, qualidade com tensões e baixo invertido: C, F#m7, Bb7M, G7(b9), D/F#.
const ACORDE = /^\(?([A-G])([#b]?)((?:m(?!aj)|maj|dim|aug|sus|add|M|º|°|ø|\+|-|\d|[#b](?=\d)|\([#b\d,+M-]+\))*)(?:\/([A-G])([#b]?))?\)?$/
const SEPARADOR = /^(?:\||\|\||\/|-|–|%|\d+x|x\d+|\[?(?:intro|solo|refrão|refrao|final)[:\]]*)$/i

export function transporAcorde(acorde: string, semitons: number, comBemol = false): string {
  const partes = ACORDE.exec(acorde)
  if (!partes) return acorde
  const nomes = comBemol ? bemois : sustenidos
  const mover = (letra: string, acidente: string) => {
    const altura = naturais[letra] + (acidente === '#' ? 1 : acidente === 'b' ? -1 : 0) + semitons
    return nomes[(altura % 12 + 12) % 12]
  }
  const [, letra, acidente, qualidade, baixo, acidenteBaixo] = partes
  const abre = acorde.startsWith('(') ? '(' : ''
  const fecha = abre && acorde.endsWith(')') ? ')' : ''
  return `${abre}${mover(letra, acidente)}${qualidade}${baixo ? `/${mover(baixo, acidenteBaixo)}` : ''}${fecha}`
}

/** Uma linha é de cifra quando só tem acordes e marcações. Assim, "A" ou "E" no meio da letra ficam intactos. */
export function ehLinhaDeCifra(linha: string): boolean {
  const itens = linha.trim().split(/\s+/)
  return itens.some((item) => ACORDE.test(item)) && itens.every((item) => ACORDE.test(item) || SEPARADOR.test(item))
}

/** Transpõe preservando a coluna de cada acorde, para ele continuar sobre a mesma sílaba. */
export function transporLinha(linha: string, semitons: number, comBemol = false): string {
  if (semitons % 12 === 0 || !ehLinhaDeCifra(linha)) return linha
  let saida = ''
  for (const { 0: item, index } of linha.matchAll(/\S+/g)) {
    if (saida && saida.length >= index) saida += ' '
    saida = saida.padEnd(index) + transporAcorde(item, semitons, comBemol)
  }
  return saida
}

export interface LinhaCaderno {
  texto: string
  cifra: boolean
}

export function prepararTexto(texto: string, semitons: number, comBemol = false): LinhaCaderno[] {
  return texto.replaceAll('\t', '    ').split(/\r?\n/).map((linha) => ({
    texto: transporLinha(linha, semitons, comBemol), cifra: ehLinhaDeCifra(linha),
  }))
}
