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

/**
 * Separa um bloco de bytes em mensagens de canal. O Android pode juntar várias teclas no mesmo bloco, e o
 * teclado pode omitir o comando quando ele se repete. `comando` guarda esse estado entre os blocos.
 */
export function separarMensagensMidi(bytes: readonly number[], comando = 0): { mensagens: number[][]; comando: number } {
  const mensagens: number[][] = []
  let atual = comando
  let dados: number[] = []

  for (const byte of bytes) {
    if (byte >= 0xf8) continue
    if (byte >= 0x80) {
      // Mensagens de sistema, como SysEx, encerram o comando em curso e não interessam à prática.
      atual = byte < 0xf0 ? byte : 0
      dados = []
      continue
    }
    if (!atual) continue
    dados.push(byte)
    const tipo = atual & 0xf0
    if (dados.length === (tipo === 0xc0 || tipo === 0xd0 ? 1 : 2)) {
      mensagens.push([atual, ...dados])
      dados = []
    }
  }
  return { mensagens, comando: atual }
}
