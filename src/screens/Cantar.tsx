import { useEffect, useMemo, useRef, useState } from 'react'
import { repertorioTocar, type MusicaTocar } from '../content/repertorioTocar'
import { criarTentativa } from '../lib/aparelho'
import type { Tentativa } from '../lib/aprendizado'
import {
  avaliarNoTempo, cantouComSeguranca, desvioDaNota, escutaInicial, escutarNota, faixasIniciais, habilidadeDeCanto, melodiaDoTrecho,
  permanencia, temMelodiaCantavel, tomDoTrecho, TOLERANCIA_VOZ, type AmostraCantada, type EstadoEscuta, type FaixaInicial, type RetornoNota,
} from '../lib/cantar'
import { nomeNotaMidi } from '../lib/entradaNotas'
import type { ExtensaoVocal } from '../lib/exerciciosVoz'
import { listarMusicasLocais } from '../lib/repertorioLocal'
import { somNota, sonsMetronomo } from '../lib/sintese'
import { usarSessaoDeCanto } from '../lib/usarSessaoDeCanto'
import { VisualizadorVoz, type PontoCantado } from './VisualizadorVoz'

type Modo = 'espera' | 'tempo' | 'memoria'
type Fase = 'livre' | 'preparando' | 'cantando' | 'concluido'

/** Metade da janela de análise mais a entrada do microfone. */
const ATRASO_DA_ESCUTA = 90

export function EscolherFaixa({ faixa, escolher, disabled, medir }: {
  faixa: FaixaInicial
  escolher: (faixa: FaixaInicial) => void
  disabled: boolean
  medir?: () => void
}) {
  return (
    <div className="faixa-voz">
      <label className="campo">Altura da voz
        <select value={faixa} disabled={disabled} onChange={(e) => escolher(e.currentTarget.value as FaixaInicial)}>
          {Object.entries(faixasIniciais).map(([id, { nome }]) => <option key={id} value={id}>{nome}</option>)}
        </select>
      </label>
      {medir && <button type="button" disabled={disabled} onClick={medir}>Medir minha extensão</button>}
    </div>
  )
}

function descreverRetorno(retornos: readonly RetornoNota[]) {
  if (cantouComSeguranca(retornos)) return 'Você cantou a melodia perto do centro das notas.'
  const contar = (tipo: RetornoNota) => retornos.filter((retorno) => retorno === tipo).length
  if (contar('pouco-som') > retornos.length / 2) return 'Ouvi pouco som contínuo. Experimente chegar mais perto do aparelho, sem aumentar o volume da voz.'
  if (contar('abaixo') > contar('acima')) return 'Algumas notas ficaram um pouco abaixo. Ouça de novo e pense na nota antes de cantar.'
  if (contar('acima') > contar('abaixo')) return 'Algumas notas ficaram um pouco acima. Solte o ar com calma e ouça de novo.'
  return 'Algumas notas escaparam. Ouça de novo e tente com um andamento mais lento.'
}

function CantarTrecho({ notas, bpmInicial, acompanhamento, pulsosPorCompasso, habilidade, tentativas, registrar }: {
  notas: ReturnType<typeof melodiaDoTrecho>
  bpmInicial: number
  acompanhamento: readonly { nota: number; pulso: number; duracao: number }[]
  pulsosPorCompasso: number
  habilidade: Tentativa['habilidade']
  tentativas: readonly Tentativa[]
  registrar: (tentativa: Tentativa) => void
}) {
  const [modo, definirModo] = useState<Modo>('espera')
  const [bpm, definirBpm] = useState(bpmInicial)
  const [fones, definirFones] = useState(false)
  const [fase, definirFase] = useState<Fase>('livre')
  const [estado, definirEstado] = useState<EstadoEscuta>(escutaInicial)
  const [pulso, definirPulso] = useState(0)
  const [retornos, definirRetornos] = useState<RetornoNota[]>()
  const [cantado, definirCantado] = useState<PontoCantado[]>()
  const quadro = useRef<HTMLElement>(null)
  const [frequencia, definirFrequencia] = useState<number>()
  const [aviso, definirAviso] = useState('')
  const pratica = useRef<{ estado: EstadoEscuta; comecoEm: number; amostras: AmostraCantada[]; ajuda: boolean }>(undefined)
  const fim = notas.at(-1)!.pulso + notas.at(-1)!.duracao
  const pulsoMs = 60_000 / bpm
  const memoria = habilidadeDeCanto(habilidade, true)
  const canto = habilidadeDeCanto(habilidade)
  const acertos = (nome: string, modoTocar: 'espera' | 'tempo') => tentativas.filter((item) =>
    item.habilidade === nome && item.modoTocar === modoTocar && item.resultado === 'acerto').length
  const tempoLiberado = acertos(canto, 'espera') >= 2
  const memoriaLiberada = acertos(canto, 'tempo') >= 2

  const sessao = usarSessaoDeCanto(({ frequencia, intervalo, agora }) => {
    definirFrequencia(frequencia)
    const atual = pratica.current
    if (!atual) return

    if (modo === 'espera') {
      const alvo = notas[atual.estado.indice]
      atual.estado = escutarNota(atual.estado, notas, frequencia, intervalo, permanencia(alvo.duracao, bpm))
      definirEstado(atual.estado)
      const proxima = notas[atual.estado.indice]
      if (!proxima) {
        concluir(!atual.ajuda && atual.estado.trocas <= notas.length / 4, 'espera')
        return
      }
      sessao.mirar(proxima.nota)
      definirPulso(proxima.pulso)
      return
    }

    const p = (agora - ATRASO_DA_ESCUTA - atual.comecoEm) / pulsoMs
    atual.amostras.push({ pulso: p, frequencia })
  })
  const { mirar, parar, limparTrilha } = sessao

  useEffect(() => {
    if (fase !== 'cantando' || modo === 'espera') return
    let quadro = 0
    function animar(agora: number) {
      const atual = pratica.current
      if (!atual) return
      const p = (agora - atual.comecoEm) / pulsoMs
      const indice = Math.max(0, notas.filter((nota) => nota.pulso <= p).length - 1)
      mirar(notas[indice].nota)
      definirPulso(p)
      definirEstado((anterior) => anterior.indice === indice ? anterior : { ...escutaInicial, indice })
      if (p > fim + ATRASO_DA_ESCUTA / pulsoMs + 0.1) terminarNoTempo.current()
      else quadro = requestAnimationFrame(animar)
    }
    quadro = requestAnimationFrame(animar)
    return () => cancelAnimationFrame(quadro)
  }, [fase, modo, notas, pulsoMs, fim, mirar])

  function concluir(seguro: boolean, modoTocar: 'espera' | 'tempo') {
    pratica.current = undefined
    parar()
    definirFase('concluido')
    definirAviso('')
    registrar(criarTentativa({
      habilidade: modo === 'memoria' ? memoria : canto, resultado: seguro ? 'acerto' : 'com-ajuda',
      fonte: 'microfone', modalidade: 'executar', modoTocar,
    }))
  }

  const terminarNoTempo = useRef(() => {})
  useEffect(() => {
    terminarNoTempo.current = () => {
      const atual = pratica.current
      if (!atual) return
      const avaliadas = avaliarNoTempo(atual.amostras, notas)
      definirRetornos(avaliadas)
      definirCantado(atual.amostras.filter(({ pulso }) => pulso >= 0).map(({ pulso, frequencia }) => {
        const nota = notas[Math.max(0, notas.filter((item) => item.pulso <= pulso).length - 1)].nota
        return { pulso, altura: frequencia === undefined ? undefined : nota + desvioDaNota(frequencia, nota) / 100 }
      }))
      definirPulso(0)
      definirEstado({ ...escutaInicial, indice: notas.length })
      limparTrilha()
      // Sem som nenhum, nada foi praticado.
      if (avaliadas.every((retorno) => retorno === 'pouco-som')) {
        pratica.current = undefined
        parar()
        definirFase('livre')
        definirAviso(descreverRetorno(avaliadas))
      } else concluir(cantouComSeguranca(avaliadas), 'tempo')
    }
  })

  function interromper() {
    pratica.current = undefined
    parar()
    definirFase('livre')
    definirPulso(0)
    definirEstado(escutaInicial)
    limparTrilha()
  }

  async function iniciar() {
    interromper()
    definirAviso('')
    definirRetornos(undefined)
    definirCantado(undefined)
    definirFase('preparando')
    quadro.current?.scrollIntoView({ block: 'center' })
    try {
      const pronto = await sessao.preparar()
      if (pronto === undefined) return
      if (!pronto) {
        definirFase('livre')
        definirAviso('O microfone ficou indisponível. Confira a permissão e tente de novo.')
        return
      }
      mirar(notas[0].nota)
      const referencia = somNota(notas[0].nota, 0, 1)
      if (modo === 'espera') {
        if (await sessao.tocar([referencia], 1.25) === undefined) return
        pratica.current = { estado: escutaInicial, comecoEm: 0, amostras: [], ajuda: false }
      } else {
        const contagem = pulsosPorCompasso
        const entrada = 1.3
        const segundo = pulsoMs / 1000
        const inicioDaMelodia = entrada + contagem * segundo
        const pulsos = sonsMetronomo(bpm, fones ? contagem + Math.ceil(fim) : contagem, contagem).map((som) => ({ ...som, inicio: som.inicio + entrada }))
        const vozes = fones ? acompanhamento.map(({ nota, pulso, duracao }) =>
          somNota(nota, inicioDaMelodia + pulso * segundo, duracao * segundo, 0.09)) : []
        const comeco = await sessao.tocar([referencia, ...pulsos, ...vozes], inicioDaMelodia)
        if (comeco === undefined) return
        pratica.current = { estado: escutaInicial, comecoEm: comeco + inicioDaMelodia * 1000, amostras: [], ajuda: false }
      }
      definirFase('cantando')
    } catch {
      definirFase('livre')
      definirAviso('O áudio não ficou pronto. Toque em cantar para tentar de novo.')
    }
  }

  async function ouvirMelodia() {
    interromper()
    definirAviso('')
    try {
      const segundo = pulsoMs / 1000
      await sessao.tocar(notas.map(({ nota, pulso, duracao }) => somNota(nota, pulso * segundo, duracao * segundo * 0.95)), fim * segundo)
    } catch {
      definirAviso('O áudio não ficou pronto. Tente de novo.')
    }
  }

  async function lembrarNota() {
    const atual = pratica.current
    if (!atual) return
    atual.ajuda = true
    try {
      await sessao.tocar([somNota(notas[atual.estado.indice].nota, 0, 0.9)], 1.15)
    } catch {
      definirAviso('O áudio não ficou pronto. Tente de novo.')
    }
  }

  const ocupado = fase === 'preparando' || fase === 'cantando'
  const alvo = notas[Math.min(estado.indice, notas.length - 1)]
  const desvio = frequencia === undefined ? undefined : desvioDaNota(frequencia, alvo.nota)
  const status = fase === 'preparando' ? 'Ouça a primeira nota.'
    : fase === 'cantando' ? (modo === 'espera' ? `Cante ${nomeNotaMidi(alvo.nota).split(' ')[0]}.` : pulso < 0 ? 'Prepare-se.' : 'Cante a melodia.')
      : fase === 'concluido' ? (retornos ? descreverRetorno(retornos) : estado.trocas > notas.length / 4 ? 'Você encontrou todas as notas. Na próxima, ouça a melodia antes.' : 'Você cantou o trecho inteiro.')
        : 'Ouça a melodia e cante quando quiser.'

  return (
    <>
      <section className="painel" aria-label="Cantar a melodia" ref={quadro}>
        <div className="barra-tocar">
          <p role="status">{status}</p>
          {ocupado ? <button type="button" onClick={interromper}>Encerrar</button> : <>
            <button type="button" onClick={() => void ouvirMelodia()}>Ouvir a melodia</button>
            <button type="button" className="acao-principal" onClick={() => void iniciar()}>{fase === 'concluido' ? 'Cantar de novo' : 'Cantar'}</button>
          </>}
        </div>
        <VisualizadorVoz notas={notas} pulso={pulso} indice={ocupado || fase === 'concluido' ? estado.indice : -1} bpm={bpm}
          trilha={sessao.trilha} agora={sessao.agora} oculta={modo === 'memoria' && ocupado} 
          inteira={!ocupado} retornos={ocupado ? undefined : retornos} cantado={cantado} />
        {fase === 'cantando' && modo === 'espera' && <div className="barra-tocar">
          <p className="dica-voz" aria-hidden="true">{desvio === undefined ? 'Quando quiser.' : Math.abs(desvio) <= TOLERANCIA_VOZ ? 'Está na nota. Segure.' : desvio < 0 ? 'Suba um pouco.' : 'Desça um pouco.'}</p>
          <button type="button" onClick={() => void lembrarNota()}>Ouvir esta nota</button>
        </div>}
        {aviso && <p role="status">{aviso}</p>}
        {sessao.microfone.situacao === 'ouvindo' && !ocupado && <button type="button" onClick={sessao.microfone.desligar}>Desligar microfone</button>}
      </section>
      <section className="painel">
        <div className="opcoes-tocar-grade">
          <label className="campo">Modo
            <select value={modo} disabled={ocupado} onChange={(e) => {
              interromper()
              definirRetornos(undefined)
              definirCantado(undefined)
              definirModo(e.currentTarget.value as Modo)
            }}>
              <option value="espera">Espera</option>
              <option value="tempo" disabled={!tempoLiberado}>Com tempo</option>
              <option value="memoria" disabled={!memoriaLiberada}>De memória</option>
            </select>
          </label>
          <label className="campo">Andamento
            <select value={bpm} disabled={ocupado} onChange={(e) => definirBpm(Number(e.currentTarget.value))}>
              {[...new Set([0.7, 0.85, 1, 1.15].map((vez) => Math.round(bpmInicial * vez)))].map((item) => <option key={item} value={item}>{item} bpm</option>)}
            </select>
          </label>
        </div>
        {!tempoLiberado ? <p>Em espera, a melodia só avança quando você encontra cada nota. O modo com tempo abre depois de duas vezes completas.</p>
          : !memoriaLiberada && <p>Cantar de memória abre depois de duas vezes completas com tempo.</p>}
        {modo !== 'espera' && <label className="interruptor">
          <input type="checkbox" checked={fones} disabled={ocupado} onChange={(e) => definirFones(e.currentTarget.checked)} />
          Estou de fones. Tocar o acompanhamento junto.
        </label>}
        <p>Cantar uma oitava acima ou abaixo também vale. Fique num volume confortável e pare se sentir dor ou rouquidão.</p>
      </section>
    </>
  )
}

export function Cantar({ extensao, importarAtivo, tentativas, registrar, medirExtensao }: {
  extensao?: ExtensaoVocal
  importarAtivo: boolean
  tentativas: readonly Tentativa[]
  registrar: (tentativa: Tentativa) => void
  medirExtensao?: () => void
}) {
  const [musicaId, definirMusica] = useState('brilha-estrelinha')
  const [indice, definirIndice] = useState(0)
  const [faixaInicial, definirFaixaInicial] = useState<FaixaInicial>('media')
  const [locais, definirLocais] = useState<MusicaTocar[]>([])
  const faixa = extensao ?? faixasIniciais[faixaInicial].faixa

  useEffect(() => {
    if (!importarAtivo) return
    let ativo = true
    listarMusicasLocais().then((lista) => { if (ativo) definirLocais(lista) }, () => {})
    return () => { ativo = false }
  }, [importarAtivo])

  const catalogo = repertorioTocar.filter(temMelodiaCantavel)
  const musica = [...catalogo, ...locais].find(({ id }) => id === musicaId) ?? catalogo[0]
  const trecho = musica.trechos[indice] ?? musica.trechos[0]
  const { grave, aguda } = faixa
  const preparado = useMemo(() => {
    const semitons = tomDoTrecho(musica.trechos, trecho, { grave, aguda })
    if (semitons === undefined) return
    const melodia = melodiaDoTrecho(trecho.notas)
    const direita = trecho.notas.filter(({ mao }) => mao === 'direita')
    const inicio = Math.min(...(direita.length ? direita : trecho.notas).map(({ pulso }) => pulso))
    return {
      notas: melodia.map((nota) => ({ ...nota, nota: nota.nota + semitons })),
      acompanhamento: direita.length ? trecho.notas.filter(({ mao, pulso }) => mao === 'esquerda' && pulso >= inicio)
        .map(({ nota, pulso, duracao }) => ({ nota: nota + semitons, pulso: pulso - inicio, duracao })) : [],
    }
  }, [musica, trecho, grave, aguda])

  return (
    <>
      <section className="painel catalogo-tocar">
        <h2>Cantar uma melodia <small className="beta">beta</small></h2>
        <div className="opcoes-tocar-grade">
          <label className="campo">Música
            <select value={musica.id} onChange={(e) => {
              definirMusica(e.currentTarget.value)
              definirIndice(0)
            }}>
              <optgroup label="Catálogo do Sirene">
                {catalogo.map(({ id, titulo }) => <option key={id} value={id}>{titulo}</option>)}
              </optgroup>
              {locais.length > 0 && <optgroup label="Minhas partituras">
                {locais.map(({ id, titulo }) => <option key={id} value={id}>{titulo}</option>)}
              </optgroup>}
            </select>
          </label>
          <label className="campo">Trecho
            <select value={musica.trechos.indexOf(trecho)} onChange={(e) => definirIndice(Number(e.currentTarget.value))}>
              {musica.trechos.map(({ habilidade, nome }, i) => <option key={habilidade} value={i}>{nome}</option>)}
            </select>
          </label>
        </div>
        {extensao ? <p>O tom foi ajustado à sua extensão, de {nomeNotaMidi(grave)} a {nomeNotaMidi(aguda)}.</p>
          : <EscolherFaixa faixa={faixaInicial} escolher={definirFaixaInicial} disabled={false} medir={medirExtensao} />}
      </section>
      {preparado
        ? <CantarTrecho key={`${trecho.habilidade}-${preparado.notas[0].nota}`} notas={preparado.notas} acompanhamento={preparado.acompanhamento}
          bpmInicial={musica.bpm} pulsosPorCompasso={Math.max(1, Math.round(musica.pulsosPorCompasso ?? 4))} habilidade={trecho.habilidade} tentativas={tentativas} registrar={registrar} />
        : <p className="painel" role="status">Este trecho passa da faixa que você marcou como confortável. Escolha outro para cantar sem forçar.</p>}
    </>
  )
}
