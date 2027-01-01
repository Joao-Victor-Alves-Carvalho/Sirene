import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { habilidadesFundamentos, licoesFundamentos } from '../content/fundamentos'
import { licoesDoPercurso, percursos } from '../content/percursos'
import { validarConteudo } from '../content/validar'
import { campoCompartilhado, destinoCompartilhamento, formatosAudio } from './formatosAudio'
import { formatosPartitura, identificarFormatoPartitura } from './partituraImportada'
import { trilhaVoz } from '../content/trilhaVoz'
import { repertorioTocar } from '../content/repertorioTocar'
import { reconhecerAcorde } from './entradaNotas'
import { recursosBeta } from './beta'
import { somNota, sonsMetronomo } from './sintese'
import { iconesPwa, modoAtualizacaoPwa } from '../../vite.config'

describe('Padrões do Sirene', () => {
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

  it('usa a identidade oficial sem alterar os arquivos do Renaissance nem a identidade do PWA', () => {
    const raiz = new URL('../../public/renaissance/', import.meta.url)
    const trava = JSON.parse(readFileSync(new URL('renaissance.lock.json', raiz), 'utf8'))
    expect(trava.aplicativo).toBe('sirene')
    for (const [arquivo, resumo] of Object.entries(trava.arquivos)) {
      expect(createHash('sha256').update(readFileSync(new URL(arquivo, raiz))).digest('hex'), arquivo).toBe(resumo)
    }
    const simbolo = readFileSync(new URL('marca/simbolo.svg', raiz), 'utf8')
    const desenho = / d="([^"]+)"/.exec(simbolo)![1]
    expect(readFileSync(new URL('../screens/Simbolo.tsx', import.meta.url), 'utf8')).toContain(desenho)
    const parcial = JSON.parse(readFileSync(new URL('marca/manifest.partial.json', raiz), 'utf8'))
    expect(iconesPwa).toEqual(parcial.icons.map((icone: { src: string }) => ({ ...icone, src: `renaissance/marca/${icone.src}` })))
    const config = readFileSync(new URL('../../vite.config.ts', import.meta.url), 'utf8')
    expect(config).toMatch(/id: '\.\/',[\s\S]*start_url: '\.\/',\s*scope: '\.\/'/)
    for (const cor of [parcial.theme_color, parcial.background_color]) expect(config).toContain(cor)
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

  it('mantém os exemplos sonoros de intervalos e acordes de acordo com os rótulos e a lição', () => {
    const intervalos: Record<string, readonly number[]> = {
      segunda: [1, 2], terça: [3, 4], quarta: [5], quinta: [7], sexta: [8, 9], sétima: [10, 11], oitava: [12],
      'segunda menor': [1], 'segunda maior': [2], 'terça menor': [3], 'terça maior': [4],
      'quarta justa': [5], 'quinta justa': [7], 'sexta menor': [8], 'sexta maior': [9],
      'sétima menor': [10], 'sétima maior': [11], 'oitava justa': [12],
    }
    const fundamentais = new Map([['dó', 0], ['ré', 2], ['mi', 4], ['fá', 5], ['sol', 7], ['lá', 9], ['si', 11]])
    // No violão, “quarta corda” não é intervalo. Os acordes de lá são conferidos em percursos.test.ts.
    const exemplos = percursos.filter(({ id }) => id !== 'violao').flatMap(licoesDoPercurso).flatMap(({ paginas }) => paginas.flatMap(({ exemplos }) => exemplos ?? []))
    for (const exemplo of exemplos) {
      const { rotulo, passos } = exemplo
      const notas = passos.flatMap((passo) => passo.notas)
      const nomes = [...rotulo.matchAll(/\b(segunda|terça|quarta|quinta|sexta|sétima|oitava)(?: (menor|maior|justa))?\b/gu)]
      if (nomes.length) {
        expect(notas, rotulo).toHaveLength(nomes.length * 2)
        nomes.forEach(([nome], i) => {
          expect(intervalos[nome], rotulo).toContain(Math.abs(notas[2 * i + 1] - notas[2 * i]))
        })
      }
      const acordes = rotulo.includes('escala') || nomes.length ? []
        : [...rotulo.matchAll(/(?:(dó|ré|mi|fá|sol|lá|si) )?\b(maior|menor)\b/gu)]
      if (acordes.length) {
        expect(passos, rotulo).toHaveLength(acordes.length)
        acordes.forEach(([, fundamental, qualidade], i) => {
          const acorde = reconhecerAcorde(passos[i].notas)
          expect(acorde?.qualidade, rotulo).toBe(qualidade)
          if (fundamental) expect(acorde?.fundamental, rotulo).toBe(fundamentais.get(fundamental))
        })
      }
    }
    expect(exemplos.find(({ rotulo }) => rotulo === 'Ouvir uma terça')?.passos.map(({ notas }) => notas)).toEqual([[60], [64]])
  })

  it('mantém o baixo dos tempos fortes dentro da harmonia e preserva as durações de referência', () => {
    const [ode, brilha] = repertorioTocar
    for (const trecho of [...ode.trechos, ...brilha.trechos]) {
      const baixos = trecho.notas.filter(({ mao }) => mao === 'esquerda')
      const harmonia = trecho.harmonia ?? []
      for (const pulso of [0, 2, 4, 6]) {
        const acorde = harmonia.find((a) => a.pulso <= pulso && a.pulso + a.duracao > pulso)
        expect(acorde, trecho.habilidade).toBeDefined()
        const notas = baixos.filter((n) => n.pulso <= pulso && n.pulso + n.duracao > pulso)
        expect(notas.length, trecho.habilidade).toBeGreaterThan(0)
        for (const { nota } of notas) expect([0, 4, 7]).toContain((nota - acorde!.fundamental + 12) % 12)
      }
    }
    expect(ode.trechos.map(({ harmonia }) => harmonia?.map(({ fundamental }) => fundamental % 12))).toEqual([[0, 7], [0, 7]])
    expect(brilha.trechos.map(({ harmonia }) => harmonia?.map(({ fundamental }) => fundamental % 12))).toEqual([[0, 5, 0], [5, 0, 7, 0]])
    const melodia = (musica: typeof ode, indice: number) => musica.trechos[indice].notas.filter(({ mao }) => mao === 'direita')
    expect(melodia(ode, 1).slice(-3).map(({ pulso, duracao }) => [pulso, duracao])).toEqual([[4, 1.5], [5.5, 0.5], [6, 2]])
    expect(melodia(brilha, 0).at(-1)).toMatchObject({ nota: 67, pulso: 6, duracao: 2 })
    expect(melodia(brilha, 1).at(-1)).toMatchObject({ nota: 60, pulso: 6, duracao: 2 })
  })

  it('preserva o foco de teclado sem contorno em alvos de foco programático', () => {
    const estilos = readFileSync(new URL('../estilos.css', import.meta.url), 'utf8')
    expect(estilos).toContain(':focus-visible:not([tabindex="-1"]) { outline:')
    expect(estilos).toContain('[tabindex="-1"]:focus { outline: none; }')
  })

  it('oferece afinador, sustentação, extensão, canto e eco como betas independentes', () => {
    for (const voz of ['afinador-voz', 'voz-sustentar', 'voz-extensao', 'voz-cantar', 'voz-eco']) {
      expect(recursosBeta.find(({ id }) => id === voz)).toMatchObject({ ligadoPorPadrao: true })
    }
  })

  it('oferece aquecimentos com referência e orientação de saúde na Trilha de Voz beta', () => {
    expect(recursosBeta.find(({ id }) => id === 'voz-trilha')?.ligadoPorPadrao).toBe(true)
    expect(new Set(trilhaVoz.map(({ id }) => id)).size).toBe(trilhaVoz.length)
    expect(trilhaVoz.flatMap(({ exercicio }) => exercicio ?? [])).toEqual(['sirene', 'labios', 'escala'])
    const saude = trilhaVoz.find(({ id }) => id === 'saude')?.texto
    expect(saude).toMatch(/Pare se aparecer dor ou rouquidão/)
    expect(saude).toMatch(/professor de canto/)
  })

  it('liga a sessão e o mapa de habilidades do Início por padrão como beta', () => {
    expect(recursosBeta.find(({ id }) => id === 'inicio-guiado')).toMatchObject({ ligadoPorPadrao: true })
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

  it('mantém a identidade do app Android, de que dependem os dados e as atualizações', () => {
    const config = JSON.parse(readFileSync(new URL('../../capacitor.config.json', import.meta.url), 'utf8'))
    expect(config).toMatchObject({ appId: 'app.sirene.musica', webDir: 'dist-android' })
    expect(config.server?.hostname ?? 'localhost').toBe('localhost')
    expect(config.server?.androidScheme ?? 'https').toBe('https')
    const gradle = readFileSync(new URL('../../android/app/build.gradle', import.meta.url), 'utf8')
    expect(gradle).toMatch(/applicationId ['"]app\.sirene\.musica['"]/)
  })

  it('mantém a chave de assinatura fora do repositório', () => {
    const ignorados = readFileSync(new URL('../../.gitignore', import.meta.url), 'utf8').split('\n')
    expect(ignorados).toEqual(expect.arrayContaining(['*.jks', '*.keystore']))
    const workflow = readFileSync(new URL('../../.github/workflows/android.yml', import.meta.url), 'utf8')
    expect(workflow).toContain('secrets.SIRENE_KEYSTORE_SENHA')
  })

  it('liga por padrão os betas de tablet, progressões e Caderno', () => {
    for (const beta of ['layout-tablet', 'tocar-progressoes', 'caderno']) {
      expect(recursosBeta.find(({ id }) => id === beta)?.ligadoPorPadrao).toBe(true)
    }
  })
})
