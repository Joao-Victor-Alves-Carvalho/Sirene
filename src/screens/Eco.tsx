import { useEffect, useRef, useState } from 'react'
import { criarTentativa } from '../lib/aparelho'
import type { Tentativa } from '../lib/aprendizado'
import {
  desvioDaNota, escutaInicial, escutarNota, faixasIniciais, gerarEco, habilidadeDeEco, TAMANHOS_ECO, type EstadoEscuta, type FaixaInicial, type TamanhoEco,
} from '../lib/cantar'
import { nomeNotaMidi } from '../lib/entradaNotas'
import type { ExtensaoVocal } from '../lib/exerciciosVoz'
import { somNota } from '../lib/sintese'
import { usarSessaoDeCanto } from '../lib/usarSessaoDeCanto'
import { EscolherFaixa } from './Cantar'
import { VisualizadorVoz, type PontoCantado } from './VisualizadorVoz'

const PASSO = 0.75
const BPM = 60 / PASSO

export function Eco({ extensao, tentativas, registrar, medirExtensao }: {
  extensao?: ExtensaoVocal
  tentativas: readonly Tentativa[]
  registrar: (tentativa: Tentativa) => void
  medirExtensao?: () => void
}) {
  const acertos = (tamanho: TamanhoEco) => tentativas.filter(({ habilidade, resultado }) =>
    habilidade === habilidadeDeEco(tamanho) && resultado === 'acerto').length
  const liberados = TAMANHOS_ECO.filter((_, i) => i === 0 || acertos(TAMANHOS_ECO[i - 1]) >= 3)
  const [preferido, definirPreferido] = useState<TamanhoEco>()
  const tamanho = preferido ?? liberados.at(-1)!
  const [faixaInicial, definirFaixaInicial] = useState<FaixaInicial>('media')
  const faixa = extensao ?? faixasIniciais[faixaInicial].faixa
  const [frase, definirFrase] = useState<number[]>([])
  const [fase, definirFase] = useState<'livre' | 'ouvindo-frase' | 'cantando' | 'acerto' | 'ajuste' | 'silencio'>('livre')
  const [estado, definirEstado] = useState<EstadoEscuta>(escutaInicial)
  const [aviso, definirAviso] = useState('')
  const [cantado, definirCantado] = useState<PontoCantado[]>()
  const quadro = useRef<HTMLElement>(null)
  const pratica = useRef<{ estado: EstadoEscuta; frase: number[]; tamanho: TamanhoEco; cantou: boolean; repetida: boolean; revelada: boolean; linha: { em: number; altura?: number }[] }>(undefined)
  const relogios = useRef({ inicio: 0, fim: 0 })

  const sessao = usarSessaoDeCanto(({ frequencia, intervalo, agora }) => {
    const atual = pratica.current
    if (!atual || fase !== 'cantando') return
    atual.cantou ||= frequencia !== undefined
    const alvo = atual.frase[atual.estado.indice]
    if (atual.cantou) atual.linha.push({ em: agora, altura: frequencia === undefined ? undefined : alvo + desvioDaNota(frequencia, alvo) / 100 })
    atual.estado = escutarNota(atual.estado, atual.frase.map((nota) => ({ nota })), frequencia, intervalo, 230)
    definirEstado(atual.estado)
    const proxima = atual.frase[atual.estado.indice]
    if (proxima === undefined) encerrar(atual.estado.trocas === 0 && !atual.repetida)
    else sessao.mirar(proxima)
  })
  const { parar, limparTrilha } = sessao

  useEffect(() => {
    const atuais = relogios.current
    return () => {
      window.clearTimeout(atuais.inicio)
      window.clearTimeout(atuais.fim)
    }
  }, [])

  function encerrar(certo: boolean) {
    const atual = pratica.current
    window.clearTimeout(relogios.current.inicio)
    window.clearTimeout(relogios.current.fim)
    pratica.current = undefined
    if (!atual) return
    if (!atual.cantou) {
      definirFase('silencio')
      return
    }
    definirFase(certo ? 'acerto' : 'ajuste')
    // Cada pessoa responde no seu ritmo. A linha é esticada para caber sobre a frase.
    const sons = [...atual.linha]
    while (sons.at(-1)?.altura === undefined) sons.pop()
    const comeco = sons[0].em
    const duracao = Math.max(1, sons.at(-1)!.em - comeco)
    definirCantado(sons.map(({ em, altura }) => ({ pulso: (em - comeco) / duracao * atual.frase.length, altura })))
    // Depois de ver a resposta, repetir é treino livre e não conta como lembrar de ouvido.
    if (!atual.revelada) registrar(criarTentativa({
      habilidade: habilidadeDeEco(atual.tamanho), resultado: certo ? 'acerto' : 'com-ajuda', fonte: 'microfone', modalidade: 'executar',
    }))
  }

  function interromper() {
    pratica.current = undefined
    window.clearTimeout(relogios.current.inicio)
    window.clearTimeout(relogios.current.fim)
    parar()
    limparTrilha()
    definirFase('livre')
  }

  const terminou = fase === 'acerto' || fase === 'ajuste' || fase === 'silencio'

  async function comecar(repetir: boolean) {
    const nova = repetir && frase.length ? frase : gerarEco(tamanho, faixa)
    interromper()
    definirAviso('')
    definirEstado(escutaInicial)
    if (!nova.length) {
      definirAviso('Sua extensão salva tem uma nota só. Meça de novo para praticar frases.')
      return
    }
    definirFrase(nova)
    definirCantado(undefined)
    quadro.current?.scrollIntoView({ block: 'center' })
    definirFase('ouvindo-frase')
    try {
      const pronto = await sessao.preparar()
      if (pronto === undefined) return
      if (!pronto) {
        definirFase('livre')
        definirAviso('O microfone ficou indisponível. Confira a permissão e tente de novo.')
        return
      }
      sessao.mirar(nova[0])
      const duracao = nova.length * PASSO + 0.25
      const inicio = await sessao.tocar(nova.map((nota, i) => somNota(nota, i * PASSO, PASSO * 0.92)), duracao)
      if (inicio === undefined) return
      pratica.current = { estado: escutaInicial, frase: nova, tamanho: nova.length as TamanhoEco, cantou: false, repetida: repetir && fase === 'cantando', revelada: repetir && terminou, linha: [] }
      const espera = Math.max(0, inicio + duracao * 1000 - performance.now())
      relogios.current.inicio = window.setTimeout(() => definirFase('cantando'), espera)
      relogios.current.fim = window.setTimeout(() => encerrar(false), espera + 5000 + nova.length * 2200)
    } catch {
      definirFase('livre')
      definirAviso('O áudio não ficou pronto. Tente de novo.')
    }
  }

  const ocupado = fase === 'ouvindo-frase' || fase === 'cantando'
  const nomes = frase.map((nota) => nomeNotaMidi(nota).split(' ')[0]).join(', ')
  const status = {
    livre: 'O app toca uma frase curta. Ouça, imagine o som e cante de volta.',
    'ouvindo-frase': 'Ouça.',
    cantando: 'Sua vez. Cante a frase.',
    acerto: `Isso, era ${nomes}.`,
    ajuste: `A frase era ${nomes}. Ouça outra vez e compare com a sua linha.`,
    silencio: 'Ainda não ouvi sua voz. Chegue mais perto do aparelho e tente de novo.',
  }[fase]

  return (
    <section className="painel" ref={quadro}>
      <h2>Eco <small className="beta">beta</small></h2>
      <p role="status">{status}</p>
      {frase.length > 0 && <VisualizadorVoz notas={frase.map((nota, pulso) => ({ nota, pulso, duracao: 1 }))} pulso={0} indice={terminou ? estado.indice : -1}
        bpm={BPM} trilha={sessao.trilha} agora={sessao.agora} oculta={!terminou} inteira={terminou} cantado={cantado} />}
      <div className="acoes">
        {ocupado
          ? <button type="button" onClick={interromper}>Encerrar</button>
          : <button type="button" className="acao-principal" onClick={() => void comecar(false)}>{terminou ? 'Nova frase' : 'Começar'}</button>}
        {(terminou || fase === 'cantando') && <button type="button" onClick={() => void comecar(true)}>Ouvir de novo e cantar</button>}
        {sessao.microfone.situacao === 'ouvindo' && !ocupado && <button type="button" onClick={sessao.microfone.desligar}>Desligar microfone</button>}
      </div>
      {aviso && <p role="status">{aviso}</p>}
      <label className="campo">Tamanho da frase
        <select value={tamanho} disabled={ocupado} onChange={(e) => definirPreferido(Number(e.currentTarget.value) as TamanhoEco)}>
          {TAMANHOS_ECO.map((item) => <option key={item} value={item} disabled={!liberados.includes(item)}>{item} notas</option>)}
        </select>
      </label>
      {liberados.length < TAMANHOS_ECO.length && <p>Três frases certas de primeira abrem o próximo tamanho.</p>}
      {!extensao && <EscolherFaixa faixa={faixaInicial} escolher={(nova) => {
        definirFaixaInicial(nova)
        definirFrase([])
        definirFase('livre')
      }} disabled={ocupado} medir={medirExtensao} />}
      <p>Cantar uma oitava acima ou abaixo também vale. Fique num volume confortável.</p>
    </section>
  )
}
