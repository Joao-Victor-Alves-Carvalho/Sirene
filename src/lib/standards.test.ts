import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { habilidadesFundamentos, licoesFundamentos } from '../content/fundamentos'
import { validarConteudo } from '../content/validar'
import { campoCompartilhado, destinoCompartilhamento, formatosAudio } from './formatosAudio'
import { formatosPartitura, identificarFormatoPartitura } from './partituraImportada'
import { repertorioTocar } from '../content/repertorioTocar'
import { recursosBeta } from './beta'
import { somNota, sonsMetronomo } from './sintese'
import { iconesPwa, modoAtualizacaoPwa } from '../../vite.config'

describe('Padrões do Sirène', () => {
  it('usa a mesma versão SemVer no pacote e no lockfile', () => {
    const pacote = JSON.parse(readFileSync(new URL('../../package.json', import.meta.url), 'utf8'))
    const lock = JSON.parse(readFileSync(new URL('../../package-lock.json', import.meta.url), 'utf8'))
    const numero = '(?:0|[1-9]\\d*)'
    const letraOuHifen = '\\d*[A-Za-z-][0-9A-Za-z-]*'
    const identificador = `(?:${numero}|${letraOuHifen})`
    const semver = new RegExp(`^${numero}\\.${numero}\\.${numero}(?:-${identificador}(?:\\.${identificador})*)?(?:\\+[0-9A-Za-z-]+(?:\\.[0-9A-Za-z-]+)*)?$`)
    expect(pacote.version).toMatch(semver)
    expect(lock.version).toBe(pacote.version)
    expect(lock.packages[''].version).toBe(pacote.version)
  })

  it('tem ícones PNG de 192 e 512 pixels na configuração do PWA', () => {
    expect(iconesPwa.map(({ sizes }) => sizes)).toEqual(expect.arrayContaining(['192x192', '512x512']))
    for (const { src, sizes } of iconesPwa) {
      const tamanho = Number(sizes.split('x')[0])
      const arquivo = readFileSync(new URL(`../../public/${src}`, import.meta.url))
      expect(arquivo.subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a')
      expect(arquivo.readUInt32BE(16)).toBe(tamanho)
      expect(arquivo.readUInt32BE(20)).toBe(tamanho)
    }
  })

  it('instala novas versões automaticamente e mantém os dois acionamentos do Deploy', () => {
    expect(modoAtualizacaoPwa).toBe('autoUpdate')
    const workflow = readFileSync(new URL('../../.github/workflows/deploy.yml', import.meta.url), 'utf8')
    expect(workflow).toMatch(/^on:\n  push:\n    branches: \[main\]\n  workflow_dispatch:/m)
  })

  it('mantém os fundamentos da visão e o vínculo com o plano', () => {
    const visao = readFileSync(new URL('../../docs/VISAO.md', import.meta.url), 'utf8')
    for (const secao of [
      'O nome', 'Missão e filosofia', 'Pilares', 'Princípios de ensino',
      'Identidade visual', 'Visão de longo prazo e requisitos atuais',
    ]) {
      expect(visao.split('\n')).toContain(`## ${secao}`)
    }
    expect(visao).toContain('](PLANO.md)')
  })

  it('liga cada lição a uma habilidade única, uma explicação e uma prática', () => {
    expect(validarConteudo(habilidadesFundamentos, licoesFundamentos)).toEqual([])
    const rascunho = { id: 'rascunho', titulo: 'Rascunho', habilidade: 'teoria.notas', paginas: [], praticas: [] } as const
    expect(validarConteudo([], [rascunho, rascunho])).toEqual(expect.arrayContaining([
      'Lição repetida: rascunho', 'Lição sem habilidade cadastrada: rascunho',
      'Lição sem explicação: rascunho', 'Lição sem prática da habilidade principal: rascunho',
    ]))
  })

  it('inclui as oito lições de Fundamentos com exemplos sonoros e práticas', () => {
    expect(licoesFundamentos.map(({ id }) => id)).toEqual(expect.arrayContaining([
      'som-e-notas', 'pauta-e-clave-de-sol', 'pulso-e-ritmo', 'tons-e-semitons', 'intervalos', 'escala-maior',
      'acordes-maiores-e-menores', 'ouvir-como-musico',
    ]))
    for (const licao of licoesFundamentos) {
      expect(licao.paginas.some(({ exemplos }) => exemplos && exemplos.length > 0)).toBe(true)
    }
  })

  it('mantém o teclado USB como beta desligável', () => {
    expect(recursosBeta.find(({ id }) => id === 'teclado-midi')).toMatchObject({ ligadoPorPadrao: true })
  })

  it('gera as notas de prática com timbre de piano e reserva o clique à contagem', () => {
    expect(somNota(60).timbre).toBe('piano')
    expect(new Set(sonsMetronomo(96, 4).map(({ timbre }) => timbre))).toEqual(new Set(['pulso']))
  })

  it('oferece extensões conhecidas no seletor e recebe arquivos em uma rota relativa do PWA', () => {
    expect(formatosAudio).toEqual(expect.arrayContaining(['audio/*', '.mp3', '.m4a', '.wav', '.flac']))
    expect(destinoCompartilhamento).toMatchObject({
      action: './receber-audios',
      method: 'POST',
      enctype: 'multipart/form-data',
      params: { files: [{ name: campoCompartilhado, accept: expect.arrayContaining(formatosAudio) }] },
    })
    expect(recursosBeta.find(({ id }) => id === 'acervo-compartilhar')?.ligadoPorPadrao).toBe(true)
  })

  it('mantém o novo reprodutor como beta e oferece capa padrão local', () => {
    expect(recursosBeta.find(({ id }) => id === 'acervo-reprodutor')?.ligadoPorPadrao).toBe(true)
    expect(readFileSync(new URL('../../public/imagens/capa-acervo.webp', import.meta.url)).subarray(8, 12).toString()).toBe('WEBP')
  })

  it('exige fonte e trechos identificáveis para o repertório do modo Tocar', () => {
    const ids = repertorioTocar.flatMap(({ trechos }) => trechos.map(({ habilidade }) => habilidade))
    expect(ids.length).toBeGreaterThan(0)
    expect(new Set(ids).size).toBe(ids.length)
    for (const musica of repertorioTocar) {
      expect(musica.fonte).toMatch(/^https:\/\//)
      expect(musica.trechos.every(({ notas }) => notas.some(({ mao }) => mao === 'direita') && notas.some(({ mao }) => mao === 'esquerda'))).toBe(true)
    }
  })

  it('oferece MIDI e MusicXML no seletor de partituras com beta independente do catálogo', () => {
    expect(formatosPartitura).toEqual(expect.arrayContaining(['.mid', '.midi', '.musicxml', '.xml', '.mxl']))
    expect(identificarFormatoPartitura('Partitura.MXL')).toEqual({ formato: 'musicxml', compactado: true })
    expect(identificarFormatoPartitura('Partitura.pdf')).toBeUndefined()
    expect(recursosBeta.find(({ id }) => id === 'repertorio-midi')?.ligadoPorPadrao).toBe(true)
  })

  it('ativa todos os betas novos por padrão e usa identificadores únicos', () => {
    const ids = recursosBeta.map(({ id }) => id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const recurso of recursosBeta) {
      expect(recurso.ligadoPorPadrao, recurso.id).toBe(true)
    }
  })
})
