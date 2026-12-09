import { DOMParser, type Element } from '@xmldom/xmldom'
import { unzipSync } from 'fflate'
import type { NotaImportada, PartituraParaImportar, PistaImportada } from './partituraImportada'

const LIMITE_XML = 8_000_000
const semitons = new Map([['C', 0], ['D', 2], ['E', 4], ['F', 5], ['G', 7], ['A', 9], ['B', 11]])
const unidadesTempo = new Map([['whole', 4], ['half', 2], ['quarter', 1], ['eighth', 0.5], ['16th', 0.25]])

function* elementos(pai?: Element) {
  for (let no = pai?.firstChild; no; no = no.nextSibling) {
    if (no.nodeType === 1) yield no as Element
  }
}

function filho(pai: Element | undefined, nome: string) {
  for (const item of elementos(pai)) {
    if (item.localName === nome) return item
  }
}

function conteudo(pai: Element | undefined, nome: string) {
  return filho(pai, nome)?.textContent?.trim() || undefined
}

function lerXml(bytes: Uint8Array) {
  if (bytes.length > LIMITE_XML) throw new Error('A partitura aberta precisa ter até 8 MB.')
  const texto = new TextDecoder(undefined, { fatal: true }).decode(bytes)
  if (/<!ENTITY\s/i.test(texto)) throw new Error('A partitura contém entidades XML personalizadas.')
  const documento = new DOMParser({ locator: false, onError: () => { throw new Error() } }).parseFromString(texto, 'application/xml')
  if (!documento.documentElement) throw new Error()
  return documento.documentElement
}

export function abrirMusicXmlCompactado(bytes: Uint8Array): Uint8Array {
  function extrair(caminho: string) {
    const item = unzipSync(bytes, {
      filter: ({ name, originalSize }) => name === caminho && originalSize <= LIMITE_XML,
    })[caminho]
    if (!item?.length || item.length > LIMITE_XML) throw new Error()
    return item
  }

  try {
    const manifesto = lerXml(extrair('META-INF/container.xml'))
    const arquivo = filho(filho(manifesto, 'rootfiles'), 'rootfile')?.getAttribute('full-path')
    if (!arquivo) throw new Error()
    return extrair(arquivo)
  } catch {
    throw new Error('Não consegui abrir esse .mxl. Exporte novamente como MusicXML ou salve como .musicxml sem compactar.')
  }
}

function altura(nota: Element) {
  const pitch = filho(nota, 'pitch')
  const grau = semitons.get(conteudo(pitch, 'step') ?? '')
  const oitava = Number(conteudo(pitch, 'octave'))
  const alteracao = Number(conteudo(pitch, 'alter') ?? 0)
  if (grau === undefined || !Number.isInteger(oitava) || !Number.isInteger(alteracao)) return undefined
  const midi = 12 * (oitava + 1) + grau + alteracao
  if (midi >= 0 && midi <= 127) return midi
}

function andamento(direcao: Element) {
  const som = Number(filho(direcao, 'sound')?.getAttribute('tempo'))
  if (som > 0 && Number.isFinite(som)) return som

  const metronomo = filho(filho(direcao, 'direction-type'), 'metronome')
  const unidade = unidadesTempo.get(conteudo(metronomo, 'beat-unit') ?? '')
  const marcacao = Number(conteudo(metronomo, 'per-minute'))
  if (!unidade || !Number.isFinite(marcacao) || marcacao <= 0) return undefined
  const pontos = [...elementos(metronomo)].filter(({ localName }) => localName === 'beat-unit-dot').length
  return marcacao * unidade * (2 - 0.5 ** pontos)
}

interface Marcacoes {
  compasso: { pulso: number; valor: number }
  tempo: { pulso: number; valor: number }
}

function lerParte(parte: Element, nome: string, indice: number, marcacoes: Marcacoes): PistaImportada[] {
  const pautas = new Map<number, NotaImportada[]>()
  const ligaduras = new Map<string, NotaImportada>()
  let divisoes = 1
  let compasso = 4
  let inicio = 0

  for (const medida of elementos(parte)) {
    if (medida.localName !== 'measure') continue
    let pulso = 0
    let fim = 0
    let ultimoAtaque = 0

    for (const item of elementos(medida)) {
      if (item.localName === 'attributes') {
        const unidades = Number(conteudo(item, 'divisions'))
        if (Number.isSafeInteger(unidades) && unidades > 0) divisoes = unidades
        const tempo = filho(item, 'time')
        const unidade = Number(conteudo(tempo, 'beat-type'))
        const batidas = conteudo(tempo, 'beats')?.split('+').reduce((total, grupo) => total + Number(grupo), 0) ?? 0
        const valor = batidas * 4 / unidade
        if (valor >= 0.25 && valor <= 16) {
          compasso = valor
          if (inicio + pulso < marcacoes.compasso.pulso) marcacoes.compasso = { pulso: inicio + pulso, valor }
        }
      }
      if (item.localName === 'direction') {
        const bpm = andamento(item)
        const deslocamento = Number(conteudo(item, 'offset') ?? 0) / divisoes
        const posicao = inicio + Math.max(0, pulso + deslocamento)
        if (bpm && posicao < marcacoes.tempo.pulso) marcacoes.tempo = { pulso: posicao, valor: bpm }
      }

      const duracao = Number(conteudo(item, 'duration')) / divisoes
      if (!Number.isFinite(duracao) || duracao <= 0) continue

      if (item.localName === 'backup') {
        pulso = Math.max(0, pulso - duracao)
      }
      if (item.localName === 'forward') {
        pulso += duracao
        fim = Math.max(fim, pulso)
      }
      if (item.localName !== 'note') continue

      const acorde = Boolean(filho(item, 'chord'))
      if (!acorde) {
        ultimoAtaque = pulso
        pulso += duracao
      }
      fim = Math.max(fim, ultimoAtaque + duracao)
      const nota = altura(item)
      if (nota === undefined) continue

      const pauta = Number(conteudo(item, 'staff') ?? 1)
      if (!Number.isSafeInteger(pauta) || pauta <= 0) continue
      const posicao = inicio + ultimoAtaque
      const chave = `${pauta}:${conteudo(item, 'voice') ?? '1'}:${nota}`
      const ligacoes = [...elementos(item)].filter(({ localName }) => localName === 'tie').map((no) => no.getAttribute('type'))
      let registro = ligacoes.includes('stop') ? ligaduras.get(chave) : undefined
      if (registro && Math.abs(registro.pulso + registro.duracao - posicao) < 1e-6) {
        registro.duracao = posicao + duracao - registro.pulso
      } else {
        registro = { nota, pulso: posicao, duracao }
        const notas = pautas.get(pauta) ?? []
        notas.push(registro)
        pautas.set(pauta, notas)
      }
      if (ligacoes.includes('start')) ligaduras.set(chave, registro)
      else ligaduras.delete(chave)
    }

    // Compassos incompletos explícitos de anacruse ou de final de frase usam a duração escrita.
    inicio += medida.getAttribute('implicit') === 'yes' ? fim : Math.max(fim, compasso)
  }

  return [...pautas].map(([pauta, notas]) => ({
    id: `${indice}-${pauta}`,
    nome: pautas.size > 1 ? `${nome} · pauta ${pauta}` : nome,
    notas: notas.sort((a, b) => a.pulso - b.pulso || a.nota - b.nota),
  }))
}

export function interpretarMusicXml(bytes: Uint8Array): PartituraParaImportar {
  let raiz: Element
  try {
    raiz = lerXml(bytes)
  } catch {
    throw new Error('Não consegui ler esse MusicXML. Exporte novamente a partitura e tente de novo.')
  }
  if (raiz.localName !== 'score-partwise') {
    throw new Error('Escolha uma partitura MusicXML exportada no formato por instrumento (score-partwise).')
  }

  const nomes = new Map([...elementos(filho(raiz, 'part-list'))].map((parte) =>
    [parte.getAttribute('id'), conteudo(parte, 'part-name')?.slice(0, 80)]))
  const marcacoes: Marcacoes = {
    compasso: { pulso: Infinity, valor: 4 },
    tempo: { pulso: Infinity, valor: 120 },
  }
  const pistas = [...elementos(raiz)].filter(({ localName }) => localName === 'part').flatMap((parte, indice) =>
    lerParte(parte, nomes.get(parte.getAttribute('id')) || `Instrumento ${indice + 1}`, indice, marcacoes))

  if (!pistas.length) throw new Error('Esse MusicXML não tem notas com altura definida para praticar.')
  const tituloOriginal = conteudo(filho(raiz, 'work'), 'work-title') ?? conteudo(raiz, 'movement-title')
  return {
    tituloOriginal: tituloOriginal?.slice(0, 120),
    pistas,
    bpm: Math.min(300, Math.max(25, Math.round(marcacoes.tempo.valor))),
    pulsosPorCompasso: marcacoes.compasso.valor,
  }
}
