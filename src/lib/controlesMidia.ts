export interface AcoesMidia {
  tocar: () => void
  pausar: () => void
  parar: () => void
  anterior: () => void
  proxima: () => void
  buscar: (tempo: number) => void
}

export function comandosMidia(atuais: () => AcoesMidia): [MediaSessionAction, MediaSessionActionHandler][] {
  return [
    ['play', () => atuais().tocar()],
    ['pause', () => atuais().pausar()],
    ['stop', () => atuais().parar()],
    ['previoustrack', () => atuais().anterior()],
    ['nexttrack', () => atuais().proxima()],
    ['seekto', ({ seekTime }) => { if (seekTime !== undefined) atuais().buscar(seekTime) }],
  ]
}
