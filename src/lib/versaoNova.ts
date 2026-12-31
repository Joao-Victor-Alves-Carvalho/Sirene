const REPOSITORIO = 'Joao-Victor-Alves-Carvalho/Sirene'

export const enderecoApk = `https://github.com/${REPOSITORIO}/releases/latest/download/sirene.apk`

function partes(versao: string): number[] | undefined {
  const numeros = /^v?(\d+)\.(\d+)\.(\d+)$/.exec(versao)
  return numeros ? numeros.slice(1).map(Number) : undefined
}

export function versaoMaisNova(publicada: string, instalada: string): boolean {
  const nova = partes(publicada)
  const atual = partes(instalada)
  if (!nova || !atual) return false
  const diferente = nova.findIndex((numero, indice) => numero !== atual[indice])
  return diferente !== -1 && nova[diferente] > atual[diferente]
}

/** Consulta o GitHub só quando o João pede em Ajustes. O resto do app funciona sem rede. */
export async function buscarVersaoPublicada(): Promise<string | undefined> {
  const resposta = await fetch(`https://api.github.com/repos/${REPOSITORIO}/releases/latest`, {
    headers: { Accept: 'application/vnd.github+json' },
    signal: AbortSignal.timeout(10_000),
  })
  if (resposta.status === 404) return undefined
  if (!resposta.ok) throw new Error('Consulta indisponível.')
  const { tag_name: versao } = await resposta.json() as { tag_name?: unknown }
  return typeof versao === 'string' ? versao.replace(/^v/, '') : undefined
}
