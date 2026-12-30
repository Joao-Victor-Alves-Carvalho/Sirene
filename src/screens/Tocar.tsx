import { useEffect, useEffectEvent, useMemo, useRef, useState } from 'react'
import { progressoesTocar } from '../content/progressoesTocar'
import { repertorioTocar, type MusicaTocar, type TrechoTocar } from '../content/repertorioTocar'
import type { FonteTentativa, MaoPratica, Tentativa, VisualizacaoTocar } from '../lib/aprendizado'
import { criarTentativa } from '../lib/aparelho'
import { esconderBarrasDoSistema } from '../lib/nativo'
import { excluirMusicaLocal, listarMusicasLocais } from '../lib/repertorioLocal'
import { pararSonsGerados, prepararAudioPratica, somNota, sonsMetronomo, tocarSons, tocarVozesPratica, type SomAgendado } from '../lib/sintese'
import { ataquesDaMao, avancarTocar, responderTocar, type EstadoTocar, type ModoTocar } from '../lib/tocar'
import type { EntradaNotas } from '../lib/usarEntradaNotas'
import type { EventoNota } from '../lib/entradaNotas'
import { usarMicrofoneNotas } from '../lib/usarMicrofoneNotas'
import { ImportarPartitura } from './ImportarPartitura'
import { VisualizadorTocar } from './VisualizadorTocar'

interface Propriedades {
  entrada: EntradaNotas
  tentativas: readonly Tentativa[]
  cascataAtiva: boolean
  telaCheiaAtiva: boolean
  progressoesAtivas: boolean
  importarPartituraAtivo: boolean
  partituraRecebida?: File
  aoAbrirPartitura: () => void
  pedirPersistencia: () => Promise<void>
  registrar: (tentativa: Tentativa) => void
}

interface Sessao {
  estado: EstadoTocar
  comeco: number
  anterior: number
  fonte: FonteTentativa
  acompanhamento: number
  som?: SomAgendado
}

const inicial = { pulso: -2, indice: 0, comAjuda: false }

function dominou(tentativas: readonly Tentativa[], trecho: TrechoTocar, mao: MaoPratica, visual?: VisualizacaoTocar) {
  return tentativas.filter((item) => item.habilidade === trecho.habilidade && item.mao === mao &&
    item.modoTocar === 'espera' && (!visual || item.visualizacao === visual) && item.resultado === 'acerto').length >= 2
}

function usarMovimentoReduzido() {
  const [reduzido, definir] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  useEffect(() => {
    const consulta = window.matchMedia('(prefers-reduced-motion: reduce)')
    const atualizar = () => definir(consulta.matches)
    consulta.addEventListener('change', atualizar)
    return () => consulta.removeEventListener('change', atualizar)
  }, [])
  return reduzido
}

function PraticarTrecho({
  entrada, trecho, bpmInicial, bpmDaMusica, pulsosPorCompasso, tentativas, cascataAtiva, telaCheiaAtiva, registrar,
}: Propriedades & { trecho: TrechoTocar; bpmInicial: number; bpmDaMusica: number; pulsosPorCompasso: number }) {
  const temDireita = trecho.notas.some(({ mao }) => mao === 'direita')
  const temEsquerda = trecho.notas.some(({ mao }) => mao === 'esquerda')
  const [mao, definirMao] = useState<MaoPratica>(temDireita ? 'direita' : 'esquerda')
  const [visual, definirVisual] = useState<VisualizacaoTocar>(cascataAtiva ? 'cascata' : 'pauta')
  const [nomes, definirNomes] = useState(true)
  const [cores, definirCores] = useState(true)
  const [bpm, definirBpm] = useState(bpmInicial)
  const [volume, definirVolume] = useState(55)
  const [modo, definirModo] = useState<ModoTocar>('espera')
  const [fase, definirFase] = useState<'livre' | 'preparando' | 'tocando' | 'concluido'>('livre')
  const [estado, definirEstado] = useState<EstadoTocar>(inicial)
  const [erro, definirErro] = useState('')
  const [acende, definirAcende] = useState(false)
  const [errada, definirErrada] = useState<number>()
  const relogio = useRef<Sessao>(undefined)
  const area = useRef<HTMLElement>(null)
  const [cheia, definirCheia] = useState(false)
  const pedido = useRef(0)
  const temporizadores = useRef({ acerto: 0, erro: 0 })
  const reduzido = usarMovimentoReduzido()
  const ataques = useMemo(() => ataquesDaMao(trecho.notas, mao), [trecho, mao])
  const acompanhamento = useMemo(
    () => mao === 'juntas' ? [] : trecho.notas.filter((nota) => nota.mao !== mao).sort((a, b) => a.pulso - b.pulso),
    [trecho, mao],
  )
  const temAcorde = ataques.some(({ notas }) => new Set(notas.map(({ nota }) => nota)).size > 1)
  const microfone = usarMicrofoneNotas(entrada.tocarMicrofone, !temAcorde)
  const visualizacao = cascataAtiva ? visual : 'pauta'
  const modoTempoLiberado = dominou(tentativas, trecho, mao)
  const pontePauta = cascataAtiva && dominou(tentativas, trecho, mao, 'cascata') && !dominioNaPauta()
  const ocupado = fase === 'preparando' || fase === 'tocando'
  const milissegundosPulso = 60_000 / bpm
  const janela = Math.min(0.4, Math.max(0.16, 210 / milissegundosPulso))

  function dominioNaPauta() {
    return tentativas.some((item) => item.habilidade === trecho.habilidade && item.mao === mao &&
      item.visualizacao === 'pauta' && item.resultado === 'acerto')
  }

  useEffect(() => () => {
    pedido.current += 1
    const atual = relogio.current
    relogio.current = undefined
    atual?.som?.parar()
    pararSonsGerados()
    for (const id of Object.values(temporizadores.current)) window.clearTimeout(id)
  }, [])

  function concluir(atual: Sessao) {
    relogio.current = undefined
    atual.som?.parar()
    registrar(criarTentativa({
      habilidade: trecho.habilidade,
      resultado: atual.estado.comAjuda ? 'com-ajuda' : 'acerto',
      fonte: atual.fonte,
      modalidade: 'executar',
      visualizacao,
      mao,
      modoTocar: modo,
    }))
    definirEstado(atual.estado)
    definirFase('concluido')
    microfone.desligar()
  }

  const atualizarRelogio = useEffectEvent((agora: number) => {
    const atual = relogio.current
    if (!atual) return

    const decorrido = Math.max(0, agora - atual.anterior)
    const pulso = modo === 'tempo'
      ? (agora - atual.comeco) / milissegundosPulso - 2
      : atual.estado.pulso + Math.min(120, decorrido) / milissegundosPulso
    atual.anterior = agora
    atual.estado = avancarTocar(atual.estado, ataques, pulso, modo, janela)

    if (modo === 'espera') {
      const aSoar = []
      while (acompanhamento[atual.acompanhamento]?.pulso <= atual.estado.pulso) {
        const { nota, duracao } = acompanhamento[atual.acompanhamento++]
        aSoar.push(somNota(nota, 0, duracao * 60 / bpm, 0.1 * volume / 100))
      }
      if (aSoar.length && volume > 0) void tocarVozesPratica(aSoar).catch(() => {})
    }

    if (atual.estado.indice >= ataques.length) concluir(atual)
    else definirEstado(atual.estado)
  })

  useEffect(() => {
    if (fase !== 'tocando') return
    let quadro = 0
    function animar(agora: number) {
      atualizarRelogio(agora)
      if (relogio.current) quadro = window.requestAnimationFrame(animar)
    }
    quadro = window.requestAnimationFrame(animar)
    return () => window.cancelAnimationFrame(quadro)
  }, [fase])

  const responder = useEffectEvent((evento: EventoNota, pressionadas: readonly EventoNota[]) => {
    const atual = relogio.current
    if (!atual || evento.tipo !== 'pressionar') return

    const resposta = responderTocar(atual.estado, ataques, modo, janela, evento, pressionadas)
    if (resposta.retorno === 'aguarde') return

    atual.fonte = evento.fonte
    atual.estado = resposta.estado

    if (resposta.retorno === 'acerto') {
      definirAcende(true)
      window.clearTimeout(temporizadores.current.acerto)
      temporizadores.current.acerto = window.setTimeout(() => definirAcende(false), 220)
      if (evento.fonte === 'tela') {
        const vozes = ataques[atual.estado.indice - 1].notas.map(({ nota }) => somNota(nota, 0, 0.4))
        void tocarVozesPratica(vozes).catch(() => {})
      }
    } else {
      definirErrada(evento.nota)
      window.clearTimeout(temporizadores.current.erro)
      temporizadores.current.erro = window.setTimeout(() => definirErrada(undefined), 225)
    }
    if (atual.estado.indice >= ataques.length) concluir(atual)
    else definirEstado(atual.estado)
  })

  const fecharTelaCheia = useEffectEvent(() => {
    definirCheia(false)
    if (ocupado) interromper()
  })
  // A tela cheia ocupa um passo no histórico, para o gesto de voltar do Android sair dela sem deixar o Tocar.
  useEffect(() => {
    if (!cheia) return
    window.history.pushState({ telaCheia: true }, '')
    esconderBarrasDoSistema(true)
    const fechar = () => fecharTelaCheia()
    const tecla = (evento: KeyboardEvent) => { if (evento.key === 'Escape') fecharTelaCheia() }
    window.addEventListener('popstate', fechar)
    window.addEventListener('keydown', tecla)
    return () => {
      window.removeEventListener('popstate', fechar)
      window.removeEventListener('keydown', tecla)
      esconderBarrasDoSistema(false)
      if ((window.history.state as { telaCheia?: boolean } | null)?.telaCheia) window.history.back()
    }
  }, [cheia])

  const { assinar } = entrada
  useEffect(() => assinar((evento, pressionadas) => responder(evento, pressionadas)), [assinar])

  function interromper() {
    pedido.current += 1
    relogio.current?.som?.parar()
    pararSonsGerados()
    relogio.current = undefined
    definirFase('livre')
    definirEstado(inicial)
    microfone.desligar()
  }

  async function iniciar() {
    const numero = ++pedido.current
    definirErro('')
    definirEstado(inicial)
    definirFase('preparando')
    if (telaCheiaAtiva) definirCheia(true)
    let som: SomAgendado | undefined
    try {
      if (modo === 'tempo') {
        const bpmSegundos = 60 / bpm
        const pulsos = Math.ceil((ataques.at(-1)?.pulso ?? 0) + 3)
        const outrasVozes = volume > 0 ? acompanhamento.map(({ nota, pulso, duracao }) =>
          somNota(nota, (pulso + 2) * bpmSegundos, duracao * bpmSegundos, 0.1 * volume / 100),
        ) : []
        som = await tocarSons([...sonsMetronomo(bpm, pulsos, Number.isInteger(pulsosPorCompasso) ? pulsosPorCompasso : 4), ...outrasVozes])
      } else await prepararAudioPratica()

      if (numero !== pedido.current) {
        som?.parar()
        return
      }
      const comeco = som?.inicioEm ?? performance.now()
      relogio.current = {
        estado: inicial,
        comeco,
        anterior: comeco,
        fonte: microfone.situacao === 'ouvindo' ? 'microfone' : 'tela',
        acompanhamento: 0,
        som,
      }
      definirFase('tocando')
      if (!area.current?.classList.contains('tela-cheia')) area.current?.scrollIntoView({ block: 'center', behavior: reduzido ? 'instant' : 'smooth' })
    } catch {
      if (numero !== pedido.current) return
      definirErro('O áudio não ficou pronto. Toque em iniciar para tentar de novo.')
      definirFase('livre')
    }
  }

  const alvo = ataques[estado.indice]
  const esperando = fase === 'tocando' && modo === 'espera' && estado.pulso === alvo?.pulso
  const status = fase === 'concluido'
    ? estado.comAjuda ? 'Experimente repetir com calma.' : 'Você tocou o trecho inteiro.'
    : esperando ? (alvo.notas.length > 1 ? 'Toque as notas juntas.' : 'Toque a próxima nota.')
      : fase === 'tocando' ? (estado.pulso < 0 ? 'Prepare-se.' : 'Acompanhe o trecho.') : 'Escolha como praticar e inicie.'

  return (
    <>
      <section className={cheia ? 'painel area-tocar tela-cheia' : 'painel area-tocar'} aria-label="Prática musical" ref={area}>
        <div className="barra-tocar">
          <p role="status">{status}</p>
          {telaCheiaAtiva && !ocupado && <button type="button" className="alternar-tela-cheia" onClick={() => definirCheia(!cheia)}>
            {cheia ? 'Sair da tela cheia' : 'Tela cheia'}
          </button>}
          {ocupado
            ? <button type="button" onClick={interromper}>Encerrar prática</button>
            : <button type="button" className="acao-principal" onClick={() => void iniciar()}>{fase === 'concluido' ? 'Tocar de novo' : 'Iniciar trecho'}</button>}
        </div>
        {cores && mao === 'juntas' && <p className="legenda-maos"><span>Esquerda</span><span>Direita</span></p>}
        <VisualizadorTocar entrada={entrada} ataques={ataques} estado={estado} visualizacao={visualizacao}
          nomes={nomes} cores={cores} reduzido={reduzido} destaque={acende ? 'acerto' : esperando ? 'esperando' : undefined} errada={errada} />
      </section>
      <section className="painel opcoes-tocar">
        <div className="opcoes-tocar-grade">
          <label className="campo">Visualização
            <select value={visualizacao} onChange={(e) => definirVisual(e.currentTarget.value as VisualizacaoTocar)} disabled={ocupado || !cascataAtiva}>
              {cascataAtiva && <option value="cascata">Cascata</option>}
              <option value="pauta">Pauta</option>
              {cascataAtiva && <option value="ambos">Ambos</option>}
            </select>
          </label>
          <label className="campo">Mãos
            <select value={mao} disabled={ocupado} onChange={(e) => {
              definirMao(e.currentTarget.value as MaoPratica)
              definirModo('espera')
              definirEstado(inicial)
              definirFase('livre')
            }}>
              {temDireita && <option value="direita">Direita</option>}
              {temEsquerda && <option value="esquerda">Esquerda</option>}
              {temDireita && temEsquerda && <option value="juntas">Juntas</option>}
            </select>
          </label>
          <label className="campo">Modo
            <select disabled={ocupado} value={modo} onChange={(e) => definirModo(e.currentTarget.value as ModoTocar)}>
              <option value="espera">Espera</option><option value="tempo" disabled={!modoTempoLiberado}>Com tempo</option>
            </select>
          </label>
          <label className="campo">Andamento
            <select value={bpm} disabled={ocupado} onChange={(e) => definirBpm(Number(e.currentTarget.value))}>
              {[...new Set([48, 56, bpmInicial, 76, 88, 100, bpmDaMusica])].sort((a, b) => a - b).map((item) => <option value={item} key={item}>{item} bpm</option>)}
            </select>
          </label>
        </div>
        {!modoTempoLiberado && <p>O modo com tempo fica disponível após duas execuções completas em espera sem ajustes.</p>}
        <details>
          <summary>Visual e acompanhamento</summary>
          <label className="interruptor"><input type="checkbox" checked={nomes} onChange={(e) => definirNomes(e.currentTarget.checked)} /> Nome das notas</label>
          <label className="interruptor"><input type="checkbox" checked={cores} onChange={(e) => definirCores(e.currentTarget.checked)} /> Cores por mão</label>
          {mao !== 'juntas' && <label className="campo">Volume da outra mão
            <input type="range" min={0} max={100} value={volume} disabled={ocupado} onChange={(e) => definirVolume(e.currentTarget.valueAsNumber)} />
          </label>}
        </details>
        {pontePauta && <button type="button" disabled={ocupado} onClick={() => definirVisual('pauta')}>Revisar este trecho na pauta</button>}
        <div className="acoes">
          <button type="button" disabled={temAcorde || microfone.situacao === 'pedindo'} onClick={() => {
            if (microfone.situacao === 'ouvindo') microfone.desligar()
            else void microfone.ligar()
          }}>{microfone.situacao === 'ouvindo' ? 'Desligar microfone' : 'Usar microfone'}</button>
        </div>
        {temAcorde ? <p>Use MIDI ou a tela para tocar as notas juntas. O microfone acompanha uma nota por vez.</p>
          : <p>O microfone é opcional e analisa o som no aparelho. Com acompanhamento, fones ajudam a separar os sons.</p>}
        {microfone.situacao === 'falhou' && <p role="status">O microfone não ficou disponível. Você pode tocar na tela ou usar MIDI.</p>}
        {erro && <p role="status">{erro}</p>}
      </section>
    </>
  )
}

export function Tocar(propriedades: Propriedades) {
  const [musicaId, definirMusica] = useState(repertorioTocar[0].id)
  const [indice, definirIndice] = useState(0)
  const [locais, definirLocais] = useState<MusicaTocar[]>([])
  const [aviso, definirAviso] = useState('')
  const [confirmarExclusao, definirConfirmarExclusao] = useState(false)
  const [excluindo, definirExcluindo] = useState(false)

  useEffect(() => {
    if (!propriedades.importarPartituraAtivo) return
    let ativo = true
    listarMusicasLocais().then(
      (lista) => { if (ativo) definirLocais(lista) },
      () => { if (ativo) definirAviso('Não consegui abrir suas músicas salvas neste aparelho.') },
    )
    return () => { ativo = false }
  }, [propriedades.importarPartituraAtivo])

  const musicas = [
    ...repertorioTocar,
    ...(propriedades.progressoesAtivas ? progressoesTocar : []),
    ...(propriedades.importarPartituraAtivo ? locais : []),
  ]
  const musica = musicas.find(({ id }) => id === musicaId) ?? repertorioTocar[0]
  const local = locais.some(({ id }) => id === musica.id)
  const trecho = musica.trechos[indice] ?? musica.trechos[0]

  function selecionar(id: string) {
    definirMusica(id)
    definirIndice(0)
    definirConfirmarExclusao(false)
    definirAviso('')
  }

  async function excluir() {
    definirExcluindo(true)
    try {
      await excluirMusicaLocal(musica.id)
      definirLocais((lista) => lista.filter(({ id }) => id !== musica.id))
      selecionar(repertorioTocar[0].id)
      definirAviso('Música removida deste aparelho.')
    } catch {
      definirAviso('Não consegui remover a música. Tente novamente.')
    } finally {
      definirExcluindo(false)
    }
  }

  return (
    <div className="tocar">
      {!propriedades.telaCheiaAtiva && <a className="acao voltar-tocar" href="#estudo">Voltar a Estudo</a>}
      <h1>Tocar <small className="beta">beta</small></h1>
      {propriedades.importarPartituraAtivo && <ImportarPartitura recebida={propriedades.partituraRecebida} aoAbrirRecebida={propriedades.aoAbrirPartitura} pedirPersistencia={propriedades.pedirPersistencia} aoImportar={(nova) => {
        definirLocais((lista) => [...lista.filter(({ id }) => id !== nova.id), nova])
        selecionar(nova.id)
      }} />}
      <section className="painel catalogo-tocar">
        <div><h2>{musica.titulo}</h2><p>{musica.compositor ?? 'Música do aparelho'}</p></div>
        <label className="campo">Música
          <select value={musica.id} disabled={excluindo} onChange={(e) => selecionar(e.currentTarget.value)}>
            <optgroup label="Catálogo do Sirène">
              {repertorioTocar.map(({ id, titulo }) => <option value={id} key={id}>{titulo}</option>)}
            </optgroup>
            {propriedades.progressoesAtivas && <optgroup label="Progressões de acordes (beta)">
              {progressoesTocar.map(({ id, titulo }) => <option value={id} key={id}>{titulo}</option>)}
            </optgroup>}
            {propriedades.importarPartituraAtivo && locais.length > 0 && (
              <optgroup label="Minhas partituras">
                {locais.map(({ id, titulo }) => <option value={id} key={id}>{titulo}</option>)}
              </optgroup>
            )}
          </select>
        </label>
        <label className="campo">Trecho
          <select value={musica.trechos.indexOf(trecho)} disabled={excluindo} onChange={(e) => definirIndice(Number(e.currentTarget.value))}>
            {musica.trechos.map(({ habilidade, nome }, item) => <option key={habilidade} value={item}>{nome}</option>)}
          </select>
        </label>
        {local && (confirmarExclusao ? (
          <div className="acoes">
            <button type="button" disabled={excluindo} onClick={() => void excluir()}>Confirmar remoção</button>
            <button type="button" disabled={excluindo} onClick={() => definirConfirmarExclusao(false)}>Cancelar remoção</button>
          </div>
        ) : <button type="button" onClick={() => definirConfirmarExclusao(true)}>Remover do aparelho</button>)}
        {aviso && <p role="status">{aviso}</p>}
      </section>
      <PraticarTrecho key={trecho.habilidade} {...propriedades} trecho={trecho}
        bpmInicial={local ? Math.min(76, musica.bpm) : musica.bpm}
        bpmDaMusica={musica.bpm} pulsosPorCompasso={musica.pulsosPorCompasso ?? 4} />
    </div>
  )
}
