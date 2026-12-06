export function toleranciaRitmo(bpm: number): number {
  return Math.max(110, Math.min(200, (60_000 / bpm) * 0.25))
}

export function ritmoConfere(marcas: readonly number[], pulsos: readonly number[], bpm: number): boolean {
  const pulso = 60_000 / bpm
  const tolerancia = toleranciaRitmo(bpm)
  return marcas.length === pulsos.length &&
    pulsos.every((batida, indice) => Math.abs(marcas[indice] - batida * pulso) <= tolerancia)
}
