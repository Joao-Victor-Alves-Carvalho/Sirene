import type { EventoNota } from './entradaNotas'

export function interpretarMensagemMidi(
  dados: ArrayLike<number> | null, instante: number, origem: string,
): EventoNota | undefined {
  if (!dados || dados.length !== 3) return
  const comando = dados[0]
  const nota = dados[1]
  const velocidade = dados[2]
  const tipo = comando & 0xf0
  if (!Number.isInteger(comando) || comando < 0x80 || comando > 0x9f ||
    !Number.isInteger(nota) || nota < 0 || nota > 127 ||
    !Number.isInteger(velocidade) || velocidade < 0 || velocidade > 127) return

  return {
    fonte: 'midi',
    origem,
    canal: comando & 0x0f,
    nota,
    tipo: tipo === 0x90 && velocidade > 0 ? 'pressionar' : 'soltar',
    velocidade,
    instante,
  }
}
