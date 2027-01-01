import { parciaisCorda, parciaisPiano } from './timbrePiano'

export interface Som {
  timbre: 'piano' | 'corda' | 'pulso'
  frequencia: number
  inicio: number
  duracao: number
  volume: number
}

export function frequenciaMidi(nota: number): number {
  return 440 * 2 ** ((nota - 69) / 12)
}

export function somNota(nota: number, inicio = 0, duracao = 0.5, volume = 0.18): Som {
  return { timbre: 'piano', frequencia: frequenciaMidi(nota), inicio, duracao, volume }
}

export function somCorda(nota: number, inicio = 0, duracao = 0.9, volume = 0.18): Som {
  return { ...somNota(nota, inicio, duracao, volume), timbre: 'corda' }
}

export function sonsIntervalo(base: number, semitons: number): Som[] {
  return [somNota(base), somNota(base + semitons, 0.58)]
}

export function sonsAcorde(base: number, intervalos: readonly number[]): Som[] {
  const notas = [base, ...intervalos.map((intervalo) => base + intervalo)]
  return notas.map((nota) => somNota(nota, 0, 0.85, 0.25 / notas.length))
}

export function sonsMetronomo(bpm: number, pulsos: number, porCompasso = 4): Som[] {
  if (!Number.isFinite(bpm) || bpm < 25 || bpm > 300 ||
    !Number.isInteger(pulsos) || pulsos < 1 || pulsos > 256 ||
    !Number.isInteger(porCompasso) || porCompasso < 1) return []

  return Array.from({ length: pulsos }, (_, indice) => ({
    timbre: 'pulso',
    frequencia: indice % porCompasso === 0 ? 1320 : 880,
    inicio: indice * 60 / bpm,
    duracao: 0.06,
    volume: 0.2,
  }))
}

export interface SomAgendado {
  inicioEm: number
  parar: () => void
}

let contexto: AudioContext | undefined
let sessao: SomAgendado | undefined
let laco: { parar: () => void } | undefined
const teclas = new Set<SomAgendado>()
const LIMITE_TECLAS = 8

async function obterAudio(): Promise<AudioContext> {
  const audio = contexto ??= new AudioContext()
  if (audio.state !== 'running') await audio.resume()
  return audio
}

export function pararSonsGerados(): void {
  laco?.parar()
  sessao?.parar()
  for (const tecla of teclas) tecla.parar()
}

/** Enquanto o app soa, o microfone ouviria o próprio exemplo como se fosse a resposta. */
export const haSomGerado = () => laco !== undefined || sessao !== undefined || teclas.size > 0

function agendarSons(
  audio: AudioContext, sons: readonly Som[], inicio: number, aoEncerrar: (agendamento: SomAgendado) => void,
): SomAgendado {
  const inicioEm = performance.now() + (inicio - audio.currentTime) * 1000
  const saida = audio.createGain()
  saida.connect(audio.destination)
  const osciladores = new Set<OscillatorNode>()

  const agendamento: SomAgendado = {
    inicioEm,
    parar() {
      saida.disconnect()
      for (const oscilador of osciladores) oscilador.stop()
      osciladores.clear()
      aoEncerrar(agendamento)
    },
  }

  function agendarParcial(frequencia: number, comeco: number, fim: number, configurar: (ganho: AudioParam) => void) {
    const oscilador = audio.createOscillator()
    const ganho = audio.createGain()
    oscilador.frequency.value = frequencia
    oscilador.connect(ganho).connect(saida)
    configurar(ganho.gain)
    osciladores.add(oscilador)
    oscilador.onended = () => {
      oscilador.disconnect()
      ganho.disconnect()
      if (osciladores.delete(oscilador) && osciladores.size === 0) {
        saida.disconnect()
        aoEncerrar(agendamento)
      }
    }
    oscilador.start(comeco)
    oscilador.stop(fim)
  }

  for (const som of sons) {
    const comeco = inicio + som.inicio
    const fim = comeco + som.duracao

    if (som.timbre === 'pulso') {
      agendarParcial(som.frequencia, comeco, fim, (ganho) => {
        ganho.setValueAtTime(0, comeco)
        ganho.linearRampToValueAtTime(som.volume, comeco + 0.012)
        ganho.setValueAtTime(som.volume, Math.max(comeco + 0.012, fim - 0.04))
        ganho.linearRampToValueAtTime(0, fim)
      })
      continue
    }

    const soltura = 0.07
    for (const parcial of (som.timbre === 'corda' ? parciaisCorda : parciaisPiano)(som.frequencia, audio.sampleRate)) {
      agendarParcial(parcial.frequencia, comeco, fim + soltura, (ganho) => {
        const pico = som.volume * parcial.intensidade
        const ataque = Math.min(parcial.ataque, som.duracao / 2)
        const cauda = pico * Math.exp(-(som.duracao - ataque) / parcial.decaimento)
        ganho.setValueAtTime(0, comeco)
        ganho.linearRampToValueAtTime(pico, comeco + ataque)
        ganho.exponentialRampToValueAtTime(Math.max(0.00001, cauda), fim)
        ganho.linearRampToValueAtTime(0, fim + soltura)
      })
    }
  }

  return agendamento
}

export async function tocarSons(sons: readonly Som[]): Promise<SomAgendado> {
  if (sons.length === 0) throw new Error('Nenhum som foi agendado.')

  const audio = await obterAudio()
  pararSonsGerados()
  sessao = agendarSons(audio, sons, audio.currentTime + 0.04, (encerrada) => {
    if (sessao === encerrada) sessao = undefined
  })
  return sessao
}

export async function prepararAudioPratica(): Promise<void> {
  await obterAudio()
}

export async function tocarVozesPratica(sons: readonly Som[], interromperSessao = false): Promise<SomAgendado> {
  const audio = await obterAudio()
  if (interromperSessao) sessao?.parar()
  if (teclas.size >= LIMITE_TECLAS) teclas.values().next().value?.parar()

  const tecla = agendarSons(audio, sons, audio.currentTime + 0.012, (encerrada) => {
    teclas.delete(encerrada)
  })
  teclas.add(tecla)
  return tecla
}

export const tocarNota = (nota: number, timbre: 'piano' | 'corda' = 'piano') =>
  tocarVozesPratica([timbre === 'corda' ? somCorda(nota) : somNota(nota, 0, 0.62)], true)

export interface CompassoDoLaco {
  sons: readonly Som[]
  duracao: number
}

/**
 * Toca compassos em sequência até alguém parar. Cada compasso entra no relógio do áudio pouco antes de soar, então
 * mudar o andamento vale já no seguinte e a contagem não deriva. As teclas continuam soando por cima.
 */
export async function iniciarLaco(
  gerar: (indice: number) => CompassoDoLaco, aoAgendar: (indice: number, inicioEm: number) => void, aoParar: () => void,
): Promise<{ parar: () => void }> {
  const audio = await obterAudio()
  pararSonsGerados()
  const ativos = new Set<SomAgendado>()
  let indice = 0
  let proximo = audio.currentTime + 0.08

  function agendar() {
    // Com a tela escondida, o navegador acorda os temporizadores só uma vez por segundo.
    const folga = document.hidden ? 2.2 : 0.3
    if (proximo < audio.currentTime) proximo = audio.currentTime + 0.05
    while (proximo < audio.currentTime + folga) {
      const { sons, duracao } = gerar(indice)
      if (sons.length) ativos.add(agendarSons(audio, sons, proximo, (encerrado) => { ativos.delete(encerrado) }))
      aoAgendar(indice, performance.now() + (proximo - audio.currentTime) * 1000)
      indice += 1
      proximo += Math.max(0.1, duracao)
    }
  }

  const relogio = window.setInterval(agendar, 60)
  document.addEventListener('visibilitychange', agendar)
  const atual = {
    parar() {
      if (laco !== atual) return
      laco = undefined
      window.clearInterval(relogio)
      document.removeEventListener('visibilitychange', agendar)
      for (const som of [...ativos]) som.parar()
      aoParar()
    },
  }
  laco = atual
  agendar()
  return atual
}

export const tocarIntervalo = (base: number, semitons: number) => tocarSons(sonsIntervalo(base, semitons))
export const tocarAcorde = (base: number, maior: boolean) => tocarSons(sonsAcorde(base, [maior ? 4 : 3, 7]))
export const tocarMetronomo = (bpm: number, pulsos: number, porCompasso = 4) =>
  tocarSons(sonsMetronomo(bpm, pulsos, porCompasso))
