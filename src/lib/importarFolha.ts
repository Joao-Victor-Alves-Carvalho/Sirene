/** Lê textos de letra e cifra: .txt comum ou ChordPro, em que o acorde vem entre colchetes no meio da letra. */
export const extensoesFolha = ['.txt', '.cho', '.crd', '.chopro', '.chordpro', '.pro'] as const

const LIMITE = 200_000
const diretiva = /^\{\s*([\w-]+)\s*(?::\s*(.*?))?\s*\}$/
const acordeNoTexto = /\[([^\]\s]{1,16})\]/g
const secoes: Record<string, string> = {
  start_of_chorus: 'Refrão', soc: 'Refrão', start_of_verse: 'Estrofe', sov: 'Estrofe', start_of_bridge: 'Ponte', sob: 'Ponte', chorus: 'Refrão',
}

/** Põe cada acorde em uma linha própria, na coluna da sílaba em que ele estava. */
function separarAcordes(linha: string): string[] {
  let letra = ''
  let acordes = ''
  let fim = 0
  for (const { 0: marca, 1: acorde, index } of linha.matchAll(acordeNoTexto)) {
    letra += linha.slice(fim, index)
    if (acordes && acordes.length >= letra.length) letra = letra.padEnd(acordes.length + 1)
    acordes = acordes.padEnd(letra.length) + acorde
    fim = index + marca.length
  }
  letra += linha.slice(fim)
  return letra.trim() ? [acordes, letra.trimEnd()] : [acordes]
}

export function lerFolha(nomeArquivo: string, conteudo: string): { titulo: string; texto: string } {
  if (conteudo.length > LIMITE) throw new Error('Arquivo grande demais para o Caderno.')
  if (conteudo.includes('\0')) throw new Error('O arquivo não é de texto.')
  let titulo = nomeArquivo.replace(/\.[^.]+$/, '').trim()
  const linhas = conteudo.replace(/^\uFEFF/, '').split(/\r?\n/)
  const ehChordPro = linhas.some((linha) => diretiva.test(linha.trim())) ||
    linhas.some((linha) => [...linha.matchAll(acordeNoTexto)].some(([, acorde]) => /^[A-G][#b]?(?:$|[\dmMsad(/°º+-])/.test(acorde)))
  const saida = !ehChordPro ? linhas : linhas.flatMap((linha) => {
    if (linha.startsWith('#')) return []
    const comando = diretiva.exec(linha.trim())
    if (comando) {
      const [, nome, valor = ''] = comando
      const chave = nome.toLowerCase()
      if ((chave === 'title' || chave === 't') && valor) titulo = valor
      if (['comment', 'c', 'ci', 'cb', 'key', 'subtitle', 'st', 'artist', 'composer'].includes(chave)) return valor ? [chave === 'key' ? `Tom: ${valor}` : valor] : []
      return secoes[chave] ? [valor || secoes[chave]] : []
    }
    return linha.includes('[') ? separarAcordes(linha) : [linha]
  })
  const texto = saida.join('\n').trim()
  if (!texto) throw new Error('O arquivo está vazio.')
  return { titulo: titulo.slice(0, 120) || 'Folha importada', texto }
}
