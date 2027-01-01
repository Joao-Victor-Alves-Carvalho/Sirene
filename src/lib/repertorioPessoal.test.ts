import { describe, expect, it } from 'vitest'
import { importarProgresso, mergeProgress, normalizeProgress } from './progresso'
import { normalizarReferencia } from './referenciaExterna'
import { anotarPratica, evolucaoDaPeca, guardarPeca, removerDoRepertorio, unirRepertorios, type Peca, type RegistroPratica } from './repertorioPessoal'

const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`
const peca: Peca = {
  id: id(1), titulo: 'Maré baixa', autoria: 'propria', instrumento: 'violao', estado: 'estudando', tom: 'Em', andamentoAlvo: 92,
  dificuldades: 'Troca de Em para C', anotacoes: '', criadaEm: 1000, atualizadaEm: 1000,
  trechos: [{ id: id(20), nome: 'Ponte', dificuldade: 'pestana', resolvido: false }],
  vinculos: [{ tipo: 'caderno', id: id(30), nome: 'Maré baixa' }],
}
const registro = (n: number, dados: Partial<RegistroPratica> = {}): RegistroPratica => ({
  id: id(100 + n), aparelhoId: id(9), em: 2000 + n, pecaId: peca.id, instrumento: 'violao', atividade: '', como: 'fluiu', nota: '', ...dados,
})
const vazio = unirRepertorios()

describe('Repertório pessoal', () => {
  it('guarda, edita e mede a evolução sem perder o histórico', () => {
    let repertorio = guardarPeca(vazio, peca, 1500)
    repertorio = anotarPratica(repertorio, registro(1, { bpm: 60, como: 'quase' }))
    repertorio = anotarPratica(repertorio, registro(2, { bpm: 72, trechoId: id(20) }))
    repertorio = anotarPratica(repertorio, registro(3, { bpm: 96, como: 'pede-calma' }))
    repertorio = guardarPeca(repertorio, { ...peca, titulo: 'Maré alta' }, 1200)
    expect(repertorio.pecas.map(({ titulo }) => titulo)).toEqual(['Maré alta'])
    expect(evolucaoDaPeca(repertorio, peca.id)).toMatchObject({ primeiro: 60, atual: 72, ultimaPratica: 2003 })
    expect(evolucaoDaPeca(repertorio, peca.id, id(20)).registros).toHaveLength(1)
    expect(evolucaoDaPeca(repertorio, id(2))).toEqual({ registros: [], primeiro: undefined, atual: undefined, ultimaPratica: undefined })
  })

  it('une aparelhos em qualquer ordem, com a edição mais recente e todas as anotações', () => {
    const a = { pecas: [{ ...peca, titulo: 'Antiga', atualizadaEm: 3000 }], registros: [registro(1)] }
    const b = { pecas: [{ ...peca, titulo: 'Nova', atualizadaEm: 4000 }], registros: [registro(2), registro(1)] }
    const uniao = unirRepertorios(a, b)
    expect(unirRepertorios(b, a)).toEqual(uniao)
    expect(unirRepertorios(uniao, a, b)).toEqual(uniao)
    expect(uniao.pecas[0].titulo).toBe('Nova')
    expect(uniao.registros).toHaveLength(2)
  })

  it('não traz de volta de um backup antigo o que foi apagado', () => {
    const antes = { pecas: [peca], registros: [registro(1), registro(2, { pecaId: undefined })] }
    const depois = removerDoRepertorio(unirRepertorios(antes), peca.id, 9000)
    expect(depois.pecas).toEqual([])
    expect(depois.registros.map(({ id }) => id)).toEqual([id(102)])
    expect(unirRepertorios(depois, antes)).toEqual(depois)
  })

  it('descarta entradas quebradas e corrige valores fora da faixa', () => {
    const lido = unirRepertorios(null, 'x', { pecas: [null, { id: 'x' }, { ...peca, titulo: '  ' }, { ...peca, estado: 'outro', andamentoAlvo: 9999, trechos: [{}], vinculos: [{ tipo: 'url', id: 'a' }] }], registros: [{}, { ...registro(1), bpm: 'rápido' }] })
    expect(lido.pecas).toHaveLength(1)
    expect(lido.pecas[0]).toMatchObject({ estado: 'estudando', trechos: [], vinculos: [] })
    expect(lido.pecas[0].andamentoAlvo).toBeUndefined()
    expect(lido.registros[0].bpm).toBeUndefined()
  })

  it('entra no backup e na mesclagem do progresso', () => {
    const atual = { ...normalizeProgress(null), repertorio: guardarPeca(vazio, peca, 1000) }
    const arquivo = importarProgresso(JSON.stringify(atual))
    expect(normalizeProgress(arquivo)).toEqual(normalizeProgress(atual))
    const outro = { ...normalizeProgress(null), repertorio: anotarPratica(vazio, registro(5)) }
    const uniao = mergeProgress(outro, arquivo)
    expect(uniao.repertorio.pecas).toHaveLength(1)
    expect(uniao.repertorio.registros).toHaveLength(1)
    expect(mergeProgress({ versao: 3, tentativas: [] }, arquivo).repertorio.pecas).toHaveLength(1)
  })
})

describe('Referência de outro app', () => {
  it('lê o contrato, tolera campos novos e recusa o que não identifica um projeto', () => {
    const completa = { formato: 1, origem: 'serenity', projeto: 'p-1', titulo: 'Farol', bpm: 84, compasso: '3/4', tom: 'Dm', secoes: [{ nome: 'A', compassoInicial: 1, compassos: 8 }] }
    expect(normalizarReferencia({ ...completa, futuro: true })).toEqual(completa)
    expect(normalizarReferencia({ ...completa, compasso: 'valsa', bpm: -1, secoes: [{ nome: 'A' }] })).toEqual({ formato: 1, origem: 'serenity', projeto: 'p-1', titulo: 'Farol', tom: 'Dm' })
    expect(normalizarReferencia({ ...completa, origem: 'outro' })).toBeUndefined()
    expect(normalizarReferencia({ formato: 1, origem: 'serenity' })).toBeUndefined()
  })
})
