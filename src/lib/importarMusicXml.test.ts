import { strToU8, zipSync } from 'fflate'
import { describe, expect, it } from 'vitest'
import { abrirMusicXmlCompactado, interpretarMusicXml } from './importarMusicXml'
import { montarMusicaImportada, sugerirMaosPartitura } from './partituraImportada'
import { ataquesDaMao } from './tocar'

const cabecalho = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE score-partwise PUBLIC "-//Recordare//DTD MusicXML 4.0 Partwise//EN" "http://www.musicxml.org/dtds/partwise.dtd">`
const compasso = `<attributes>
  <divisions>4</divisions><time><beats>3</beats><beat-type>4</beat-type></time>
</attributes>`

function partitura(medidas: string) {
  return `${cabecalho}
    <score-partwise version="4.0">
      <work><work-title>Prática &amp; escuta</work-title></work>
      <part-list><score-part id="P1"><part-name>Piano</part-name></score-part></part-list>
      <part id="P1">${medidas}</part>
    </score-partwise>`
}

function nota(grau: string, oitava: number, duracao: number, opcoes = '', pauta = 1) {
  return `<note>${opcoes}<pitch><step>${grau}</step><octave>${oitava}</octave></pitch>
    <duration>${duracao}</duration><staff>${pauta}</staff></note>`
}

describe('Importação local de MusicXML', () => {
  it('lê as duas pautas, preserva acordes e posiciona notas após pausas e recuos de cursor', () => {
    const xml = partitura(`
      <measure number="1">${compasso}
        <direction><sound tempo="94"/></direction>
        ${nota('G', 4, 4)}${nota('B', 4, 4, '<chord/>')}
        <note><rest/><duration>2</duration></note>
        <note><pitch><step>F</step><alter>1</alter><octave>4</octave></pitch><duration>6</duration></note>
        <backup><duration>12</duration></backup>
        ${nota('G', 2, 8, '', 2)}
        <forward><duration>4</duration></forward>
      </measure>
      <measure number="2"><attributes><divisions>8</divisions></attributes>${nota('A', 4, 8)}</measure>`)
    const dados = interpretarMusicXml(strToU8(xml))
    expect(dados).toMatchObject({ tituloOriginal: 'Prática & escuta', bpm: 94, pulsosPorCompasso: 3 })
    expect(dados.pistas[0]).toEqual({ id: '0-1', nome: 'Piano · pauta 1', notas: [
      { nota: 67, pulso: 0, duracao: 1 },
      { nota: 71, pulso: 0, duracao: 1 },
      { nota: 66, pulso: 1.5, duracao: 1.5 },
      { nota: 69, pulso: 3, duracao: 1 },
    ] })
    expect(dados.pistas[1]).toEqual({ id: '0-2', nome: 'Piano · pauta 2', notas: [{ nota: 43, pulso: 0, duracao: 2 }] })
    const maos = sugerirMaosPartitura(dados.pistas)
    expect(maos).toEqual({ direita: '0-1', esquerda: '0-2' })
    const musica = montarMusicaImportada({ ...dados, assinatura: 'teste', formato: 'musicxml' }, 'Prática', maos)
    expect(musica.trechos[0].habilidade).toBe('tocar.musicxml-teste-0-1-0-2.trecho-1')
    expect(ataquesDaMao(musica.trechos[0].notas, 'juntas').map(({ notas }) => notas.length)).toEqual([3, 1, 1])
  })

  it('mantém um só ataque para ligaduras que atravessam o compasso e respeita a anacruse', () => {
    const xml = partitura(`
      <measure number="0" implicit="yes">${compasso}
        <direction><direction-type><metronome>
          <beat-unit>quarter</beat-unit><beat-unit-dot/><per-minute>60</per-minute>
        </metronome></direction-type></direction>
        ${nota('C', 4, 4, '<tie type="start"/>')}
      </measure>
      <measure number="1">${nota('C', 4, 4, '<tie type="stop"/>')}${nota('D', 4, 8)}</measure>`)
    const dados = interpretarMusicXml(strToU8(xml))
    expect(dados.bpm).toBe(90)
    expect(dados.pistas[0].notas).toEqual([
      { nota: 60, pulso: 0, duracao: 2 },
      { nota: 62, pulso: 2, duracao: 2 },
    ])
  })

  it('abre a partitura indicada no manifesto interno de um .mxl', () => {
    const notas = strToU8(partitura(`<measure number="1">${nota('C', 4, 1)}</measure>`))
    const bytes = zipSync({
      'META-INF/container.xml': strToU8('<container><rootfiles><rootfile full-path="Piano/estudo.xml"/></rootfiles></container>'),
      'Piano/estudo.xml': notas,
      'outro.xml': strToU8('<outra-coisa/>'),
    })
    const extraido = abrirMusicXmlCompactado(bytes)
    expect(extraido).toEqual(notas)
    expect(interpretarMusicXml(extraido).pistas[0].notas[0].nota).toBe(60)
    expect(() => abrirMusicXmlCompactado(zipSync({ 'estudo.xml': notas }))).toThrow(/Não consegui abrir esse .mxl/)
  })

  it('recusa XML inválido, outros esquemas ou partituras sem alturas tocáveis', () => {
    expect(() => interpretarMusicXml(strToU8('<score-partwise>'))).toThrow(/Não consegui ler/)
    expect(() => interpretarMusicXml(strToU8('<score-timewise/>'))).toThrow(/score-partwise/)
    expect(() => interpretarMusicXml(strToU8(partitura('<measure><note><rest/><duration>4</duration></note></measure>'))))
      .toThrow(/não tem notas com altura definida/)
  })
})
