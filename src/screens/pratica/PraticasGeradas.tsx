import { useState } from 'react'
import type { DirecaoIntervalo } from '../../content/modelo'
import type { Tentativa } from '../../lib/aprendizado'
import { niveisCoordenacao, niveisRitmo, type NivelCoordenacao, type NivelRitmo } from '../../lib/gerarRitmo'
import {
  direcoesDeIntervalo, gruposDeAcordes, gruposDeIntervalos, niveisLeitura, perguntarAcorde, perguntarCoordenacao, perguntarIntervalo,
  perguntarLeitura, perguntarMelodia, perguntarRitmo, type InstrumentoDeResposta,
} from '../../lib/perguntasLivres'
import type { EntradaNotas } from '../../lib/usarEntradaNotas'
import { PraticaGerada } from './PraticaGerada'

export interface PropriedadesGeradas {
  entrada: EntradaNotas
  tentativas: readonly Tentativa[]
  registrar: (tentativa: Tentativa) => void
}

const andamentos = [50, 60, 70, 80, 90, 100, 120]

function Escolher<T extends string | number>({ rotulo, valor, itens, mudar, largo }: {
  rotulo: string
  valor: T
  itens: readonly { id: T; nome: string }[]
  mudar: (id: T) => void
  largo?: boolean
}) {
  return (
    <label className={largo ? 'campo campo-largo' : 'campo'}>{rotulo}
      <select value={valor} onChange={(e) => mudar(itens.find(({ id }) => String(id) === e.currentTarget.value)!.id)}>
        {itens.map(({ id, nome }) => <option key={id} value={id}>{nome}</option>)}
      </select>
    </label>
  )
}

const opcoesAndamento = andamentos.map((id) => ({ id, nome: `${id} bpm` }))

export function RitmoLivre(propriedades: PropriedadesGeradas) {
  const [nivel, definirNivel] = useState<NivelRitmo>('pulso')
  const [bpm, definirBpm] = useState(70)
  return <PraticaGerada {...propriedades} titulo="Ritmo" configuracao={`${nivel}/${bpm}`} gerar={(semente) => perguntarRitmo(nivel, bpm, semente)}
    opcoes={<div className="opcoes-tocar-grade">
      <Escolher rotulo="Elemento" valor={nivel} itens={niveisRitmo} mudar={definirNivel} />
      <Escolher rotulo="Andamento" valor={bpm} itens={opcoesAndamento} mudar={definirBpm} />
    </div>} />
}

export function CoordenacaoLivre(propriedades: PropriedadesGeradas) {
  const [nivel, definirNivel] = useState<NivelCoordenacao>('juntas')
  const [bpm, definirBpm] = useState(60)
  return <PraticaGerada {...propriedades} titulo="Duas mãos" configuracao={`${nivel}/${bpm}`} gerar={(semente) => perguntarCoordenacao(nivel, bpm, semente)}
    opcoes={<div className="opcoes-tocar-grade">
      <Escolher rotulo="Padrão" valor={nivel} itens={niveisCoordenacao} mudar={definirNivel} />
      <Escolher rotulo="Andamento" valor={bpm} itens={opcoesAndamento} mudar={definirBpm} />
    </div>} />
}

export function LeituraLivre(propriedades: PropriedadesGeradas) {
  const [nivel, definirNivel] = useState(niveisLeitura[0].id)
  return <PraticaGerada {...propriedades} titulo="Leitura" configuracao={nivel} gerar={(semente) => perguntarLeitura(nivel, semente)}
    opcoes={<Escolher rotulo="Clave e notas" valor={nivel} itens={niveisLeitura} mudar={definirNivel} />} />
}

const modosDeOuvido = [
  { id: 'intervalos', nome: 'Intervalos' }, { id: 'acordes', nome: 'Acordes' }, { id: 'melodia', nome: 'Tirar de ouvido' },
] as const

export function OuvidoLivre(propriedades: PropriedadesGeradas) {
  const [modo, definirModo] = useState<typeof modosDeOuvido[number]['id']>('intervalos')
  const [intervalos, definirIntervalos] = useState(gruposDeIntervalos[0].id)
  const [direcao, definirDirecao] = useState<DirecaoIntervalo>('subindo')
  const [acordes, definirAcordes] = useState(gruposDeAcordes[0].id)
  const [tamanho, definirTamanho] = useState(3)
  const [instrumento, definirInstrumento] = useState<InstrumentoDeResposta>('teclado')
  return <PraticaGerada {...propriedades} titulo="Ouvido" configuracao={[modo, intervalos, direcao, acordes, tamanho, instrumento].join('/')}
    gerar={(semente) => modo === 'intervalos' ? perguntarIntervalo(intervalos, direcao, semente)
      : modo === 'acordes' ? perguntarAcorde(acordes, semente) : perguntarMelodia(tamanho, instrumento, semente)}
    opcoes={<>
      <div className="escolha-segmentada" role="group" aria-label="O que ouvir">
        {modosDeOuvido.map(({ id, nome }) => <button key={id} type="button" aria-pressed={modo === id} onClick={() => definirModo(id)}>{nome}</button>)}
      </div>
      <div className="opcoes-tocar-grade">
        {modo === 'intervalos' && <>
          <Escolher largo rotulo="Grupo" valor={intervalos} itens={gruposDeIntervalos} mudar={definirIntervalos} />
          <Escolher rotulo="Notas" valor={direcao} itens={direcoesDeIntervalo} mudar={definirDirecao} />
        </>}
        {modo === 'acordes' && <Escolher rotulo="Grupo" valor={acordes} itens={gruposDeAcordes} mudar={definirAcordes} />}
        {modo === 'melodia' && <>
          <Escolher rotulo="Tamanho" valor={tamanho} itens={[3, 5, 7].map((id) => ({ id, nome: `${id} notas` }))} mudar={definirTamanho} />
          <Escolher rotulo="Responder no" valor={instrumento} itens={[{ id: 'teclado', nome: 'Teclado' }, { id: 'violao', nome: 'Violão' }]} mudar={definirInstrumento} />
        </>}
      </div>
    </>} />
}
