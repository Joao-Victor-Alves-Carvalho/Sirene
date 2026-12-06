export interface Som {
  frequencia: number
  inicio: number
  duracao: number
  volume: number
}

export function frequenciaMidi(nota: number): number {
  return 440 * 2 ** ((nota - 69) / 12)
}

export function somNota(nota: number, inicio = 0, duracao = 0.5, volume = 0.18): Som {
  return { frequencia: frequenciaMidi(nota), inicio, duracao, volume }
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

export function pararSonsGerados(): void {
  sessao?.parar()
  sessao = undefined
}

export async function tocarSons(sons: readonly Som[]): Promise<SomAgendado> {
  if (sons.length === 0) throw new Error('Nenhum som foi agendado.')

  const audio = contexto ??= new AudioContext()
  if (audio.state !== 'running') await audio.resume()
  pararSonsGerados()

  const inicio = audio.currentTime + 0.04
  const inicioEm = performance.now() + (inicio - audio.currentTime) * 1000
  const saida = audio.createGain()
  saida.connect(audio.destination)
  const osciladores = new Set<OscillatorNode>()

  function parar() {
    saida.disconnect()
    for (const oscilador of osciladores) oscilador.stop()
    osciladores.clear()
  }

  for (const som of sons) {
    const comeco = inicio + som.inicio
    const fim = comeco + som.duracao
    const oscilador = audio.createOscillator()
    const ganho = audio.createGain()
    oscilador.frequency.value = som.frequencia
    oscilador.connect(ganho).connect(saida)

    ganho.gain.setValueAtTime(0, comeco)
    ganho.gain.linearRampToValueAtTime(som.volume, comeco + 0.012)
    ganho.gain.setValueAtTime(som.volume, Math.max(comeco + 0.012, fim - 0.04))
    ganho.gain.linearRampToValueAtTime(0, fim)
    osciladores.add(oscilador)
    oscilador.onended = () => {
      oscilador.disconnect()
      ganho.disconnect()
      osciladores.delete(oscilador)
      if (osciladores.size === 0) {
        saida.disconnect()
        if (sessao?.parar === parar) sessao = undefined
      }
    }
    oscilador.start(comeco)
    oscilador.stop(fim)
  }

  sessao = { inicioEm, parar }
  return sessao
}

export const tocarNota = (nota: number) => tocarSons([somNota(nota)])
export const tocarIntervalo = (base: number, semitons: number) => tocarSons(sonsIntervalo(base, semitons))
export const tocarAcorde = (base: number, maior: boolean) => tocarSons(sonsAcorde(base, [maior ? 4 : 3, 7]))
export const tocarMetronomo = (bpm: number, pulsos: number, porCompasso = 4) =>
  tocarSons(sonsMetronomo(bpm, pulsos, porCompasso))
