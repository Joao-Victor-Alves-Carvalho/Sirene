import type { DirecaoIntervalo, EscolhaPreparada, PraticaEscolha } from '../content/modelo'
import { cifraDoAcorde, nomesDoAcorde, notasDoAcorde, qualidadesAcorde, type QualidadeAcorde } from './acordes'
import { alturasNaturais, nomeDoGrau, nomeNotaMidi } from './entradaNotas'

export function sorteador(semente: number) {
  let estado = semente >>> 0
  return (minimo: number, maximo: number) => {
    estado = (estado + 0x6d2b79f5) >>> 0
    let valor = Math.imul(estado ^ (estado >>> 15), estado | 1)
    valor ^= valor + Math.imul(valor ^ (valor >>> 7), valor | 61)
    const fracao = ((valor ^ (valor >>> 14)) >>> 0) / 2 ** 32
    return minimo + Math.floor(fracao * (maximo - minimo + 1))
  }
}

type Sortear = ReturnType<typeof sorteador>
type Alternativas = Pick<EscolhaPreparada, 'opcoes' | 'resposta' | 'exemplo' | 'respostaSonora' | 'explicacao'>

function sequencia(notas: readonly number[]) {
  return notas.map((nota) => ({ notas: [nota] }))
}

function altura(sortear: Sortear): Alternativas {
  const grave = sortear(48, 62)
  const agudo = grave + sortear(5, 17)
  const primeiro = sortear(0, 1) === 0
  const lugar = primeiro ? 'primeiro' : 'segundo'
  return {
    opcoes: ['O primeiro', 'O segundo'],
    resposta: primeiro ? 'O primeiro' : 'O segundo',
    exemplo: { rotulo: 'Ouvir os dois sons', passos: sequencia(primeiro ? [agudo, grave] : [grave, agudo]) },
    respostaSonora: { rotulo: 'Ouvir o som mais agudo', passos: sequencia([agudo]) },
    explicacao: `O ${lugar} som, ${nomeNotaMidi(agudo)}, é mais agudo que ${nomeNotaMidi(grave)}.`,
  }
}

function tomSemitom(sortear: Sortear): Alternativas {
  const inicioTom = sortear(50, 70)
  const inicioSemitom = sortear(50, 70)
  const tom = [inicioTom, inicioTom + 2]
  const semitom = [inicioSemitom, inicioSemitom + 1]
  const primeiro = sortear(0, 1) === 0
  const notas = primeiro ? [...tom, ...semitom] : [...semitom, ...tom]
  return {
    opcoes: ['O primeiro par', 'O segundo par'],
    resposta: primeiro ? 'O primeiro par' : 'O segundo par',
    exemplo: { rotulo: 'Ouvir os dois pares', passos: sequencia(notas).map((passo, i) => ({ ...passo, tempo: [0, 0.62, 1.7, 2.32][i] })) },
    respostaSonora: { rotulo: 'Ouvir o par com um tom', passos: sequencia(tom) },
    explicacao: `${tom.map(nomeNotaMidi).join(' e ')} estão a um tom. ${semitom.map(nomeNotaMidi).join(' e ')} estão a um semitom.`,
  }
}

function intervalo(semitons: number, graus: number, nome: string, opcoes: readonly string[], sortear: Sortear, dominado: boolean, direcao?: DirecaoIntervalo): Alternativas {
  const modo = direcao ? ['subindo', 'descendo', 'juntas'].indexOf(direcao) : dominado ? sortear(0, 2) : 0
  const candidatas = Array.from({ length: 25 - semitons }, (_, i) => i + 48)
    .filter((nota) => alturasNaturais.includes(nota % 12))
  const grave = candidatas[sortear(0, candidatas.length - 1)]
  const agudo = grave + semitons
  const grauGrave = alturasNaturais.indexOf(grave % 12)
  const nomes = [nomeDoGrau(grauGrave, grave), nomeDoGrau(grauGrave + graus, agudo)]
  if (modo === 1) nomes.reverse()
  const passos = modo === 2 ? [{ notas: [grave, agudo], duracao: 1.1 }] : sequencia(modo === 1 ? [agudo, grave] : [grave, agudo])
  const apresentacao = modo === 2 ? 'As duas notas soaram juntas.' : modo === 1 ? 'A segunda nota soou mais grave.' : 'A segunda nota soou mais aguda.'
  return {
    opcoes, resposta: nome,
    exemplo: { rotulo: 'Ouvir o intervalo', passos },
    respostaSonora: { rotulo: 'Ouvir a resposta', passos },
    explicacao: `Você ouviu uma ${nome.toLocaleLowerCase('pt-BR')} entre ${nomes.join(' e ')}. A distância é de ${semitons} ${semitons === 1 ? 'semitom' : 'semitons'}. ${apresentacao}`,
  }
}

function acorde(sortear: Sortear): Alternativas {
  const grau = sortear(0, 6)
  const fundamental = 48 + alturasNaturais[grau] + sortear(0, 1) * 12
  const maior = sortear(0, 1) === 0
  const qualidade = maior ? 'Maior' : 'Menor'
  const notas = [fundamental, fundamental + (maior ? 4 : 3), fundamental + 7]
  const passos = [{ notas, duracao: 1.2 }]
  const nomes = notas.map((nota, indice) => nomeDoGrau(grau + 2 * indice, nota))
  return {
    opcoes: ['Maior', 'Menor'], resposta: qualidade,
    exemplo: { rotulo: 'Ouvir o acorde', passos },
    respostaSonora: { rotulo: 'Ouvir o acorde certo', passos },
    explicacao: `Você ouviu ${nomes[0]} ${qualidade.toLowerCase()}: ${nomes[0]}, ${nomes[1]} e ${nomes[2]}.`,
  }
}

function qualidade(qualidades: readonly QualidadeAcorde[], sortear: Sortear): Alternativas {
  const sorteada = qualidades[sortear(0, qualidades.length - 1)]
  const classe = sortear(0, 11)
  const notas = notasDoAcorde(48 + classe, sorteada)
  const passos = [{ notas, duracao: 1.4 }, ...notas.map((nota, i) => ({ notas: [nota], tempo: 1.7 + i * 0.3, duracao: 0.4 }))]
  const nomes = nomesDoAcorde(classe, sorteada)
  return {
    opcoes: qualidades.map((id) => qualidadesAcorde[id].nome), resposta: qualidadesAcorde[sorteada].nome,
    exemplo: { rotulo: 'Ouvir o acorde', passos }, respostaSonora: { rotulo: 'Ouvir de novo', passos },
    explicacao: `Você ouviu ${cifraDoAcorde(classe, sorteada)}: ${nomes.slice(0, -1).join(', ')} e ${nomes.at(-1)}.`,
  }
}

export function prepararEscolha(pratica: PraticaEscolha, semente: number, dominado = false): EscolhaPreparada {
  const sortear = sorteador(semente)
  let preparada: EscolhaPreparada
  if ('variacao' in pratica) {
    const { variacao, ...base } = pratica
    const resultado = variacao.tipo === 'altura' ? altura(sortear)
      : variacao.tipo === 'tom-semitom' ? tomSemitom(sortear)
      : variacao.tipo === 'intervalo' ? intervalo(variacao.semitons, variacao.graus, variacao.nome, variacao.opcoes, sortear, dominado, variacao.direcao)
      : variacao.tipo === 'qualidade' ? qualidade(variacao.qualidades, sortear)
      : acorde(sortear)
    preparada = { ...base, ...resultado }
  } else preparada = pratica

  const opcoes = [...preparada.opcoes]
  for (let i = opcoes.length - 1; i > 0; i -= 1) {
    const j = sortear(0, i)
    const opcao = opcoes[i]
    opcoes[i] = opcoes[j]
    opcoes[j] = opcao
  }
  return { ...preparada, opcoes }
}
