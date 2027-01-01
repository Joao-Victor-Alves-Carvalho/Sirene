import { describe, expect, it } from 'vitest'
import { repertorioTocar } from '../content/repertorioTocar'
import { montarMapa } from './mapaHabilidades'
import { montarSessao } from './sessaoInicio'
import type { Tentativa } from './aprendizado'
import { unirRepertorios } from './repertorioPessoal'

const DIA = 86_400_000
const recursos = { estudo: true, sustentacao: true, trilhaVoz: true, tocar: true, acervo: true }

function tentativa(dados: Partial<Tentativa> & Pick<Tentativa, 'habilidade'>, identificador = 1): Tentativa {
  return {
    id: `00000000-0000-4000-8000-${String(identificador).padStart(12, '0')}`,
    aparelhoId: '00000000-1000-4000-8000-000000000001',
    em: 0, resultado: 'acerto', fonte: 'tela', modalidade: 'reconhecer', ...dados,
  }
}

describe('Início guiado', () => {
  it('mistura revisão vencida, nova lição e Voz em sete minutos', () => {
    const etapas = montarSessao([tentativa({ habilidade: 'teoria.notas' })], 2 * DIA, recursos)
    expect(etapas.map(({ destino }) => destino)).toEqual(['#estudo/revisar', '#estudo/pauta-e-clave-de-sol', '#voz/sustentar'])
    expect(etapas.reduce((total, etapa) => total + etapa.minutos, 0)).toBe(7)
  })

  it('respeita recursos desligados e mantém uma prática alternativa', () => {
    expect(montarSessao([], DIA, { ...recursos, estudo: false, sustentacao: false }).map(({ destino }) => destino))
      .toEqual(['#voz/trilha', '#tocar'])
  })

  it('intercala as práticas de voz pela que ficou mais tempo sem aparecer', () => {
    const voz = { ...recursos, estudo: false, cantar: true, eco: true }
    const destino = (tentativas: Tentativa[]) => montarSessao(tentativas, DIA, voz)[0].destino
    const sustentou = tentativa({ habilidade: 'voz.sustentar', em: 3 }, 1)
    const ecoou = tentativa({ habilidade: 'voz.eco-3', em: 5 }, 2)
    const cantou = tentativa({ habilidade: 'cantar.ode-alegria.frase-1', em: 4 }, 3)
    expect(destino([])).toBe('#voz/sustentar')
    expect(destino([sustentou])).toBe('#voz/eco')
    expect(destino([sustentou, ecoou])).toBe('#voz/cantar')
    expect(destino([sustentou, ecoou, cantou])).toBe('#voz/sustentar')
  })

  it('mostra no mapa o Eco e o canto separado do que foi tocado', () => {
    const habilidade = repertorioTocar[0].trechos[0].habilidade
    const mapa = montarMapa([tentativa({ habilidade, modalidade: 'executar' })], DIA, {
      estudo: false, sustentacao: false, eco: true, canto: [repertorioTocar[0]], musicas: [], cascata: true,
    })
    expect(mapa.map(({ id }) => id)).toEqual(['Voz', 'Cantar'])
    expect(mapa[1].entradas[0].linhas.map(({ nivel }) => nivel)).toEqual(['Ainda não praticada', 'Ainda não praticada'])
  })

  it('considera reconhecimento, execução e visuais de Tocar em históricos separados', () => {
    const habilidade = repertorioTocar[0].trechos[0].habilidade
    const dados = [
      tentativa({ habilidade: 'teoria.pauta' }, 1),
      tentativa({ habilidade, visualizacao: 'cascata', modalidade: 'executar' }, 2),
    ]
    const mapa = montarMapa(dados, DIA, { estudo: true, sustentacao: true, musicas: repertorioTocar, cascata: true })
    const pauta = mapa[0].entradas.find(({ id }) => id === 'teoria.pauta')
    expect(pauta?.linhas).toEqual([
      { nome: 'Reconhece', nivel: 'Em prática', revisao: true },
      { nome: 'Executa', nivel: 'Ainda não praticada', revisao: false },
    ])
    const tocar = mapa[2].entradas.find(({ id }) => id === habilidade)
    expect(tocar?.linhas.map(({ nome, nivel }) => [nome, nivel])).toEqual([
      ['Toca com Cascata', 'Em prática'],
      ['Lê na Pauta', 'Ainda não praticada'],
      ['Pauta e Cascata juntas', 'Ainda não praticada'],
    ])
  })

  it('segue o percurso escolhido e lembra a música em estudo há mais tempo sem prática', () => {
    const peca = (numero: number, titulo: string, estado: string) => ({
      id: `00000000-0000-4000-8000-00000000000${numero}`, titulo, estado, criadaEm: numero, atualizadaEm: numero,
    })
    const repertorio = unirRepertorios({
      pecas: [peca(1, 'Praticada ontem', 'estudando'), peca(2, 'Esquecida', 'revisar'), peca(3, 'Guardada', 'na-fila')],
      registros: [{ id: '00000000-0000-4000-8000-000000000011', aparelhoId: '00000000-1000-4000-8000-000000000001', em: DIA, pecaId: peca(1, '', '').id }],
    })
    const etapas = montarSessao([], 2 * DIA, { ...recursos, percurso: 'violao', repertorio })
    expect(etapas.map(({ destino }) => destino)).toEqual(['#estudo/violao-conhecer', `#repertorio/${peca(2, '', '').id}`, '#voz/sustentar'])
  })

  it('separa o mapa por percurso e mostra da prática livre só o que já foi experimentado', () => {
    const dados = [tentativa({ habilidade: 'ritmo.livre-colcheias', modalidade: 'executar' }, 1), tentativa({ habilidade: 'ouvido.intervalo.3m' }, 2)]
    const mapa = montarMapa(dados, DIA, { estudo: true, percursos: true, livre: true, sustentacao: false, musicas: [], cascata: true })
    expect(mapa.map(({ id }) => id)).toEqual(['Teoria musical', 'Teclado', 'Violão', 'Prática livre'])
    expect(mapa[3].entradas.map(({ nome }) => nome)).toEqual(['Ritmo: colcheias'])
  })
})
