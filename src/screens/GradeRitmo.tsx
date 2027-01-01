interface Voz {
  nome?: string
  ataques: readonly number[]
  movimentos?: readonly ('baixo' | 'cima')[]
}

/** O padrão em casas: uma coluna por parte do tempo, com os pulsos numerados. */
export function GradeRitmo({ vozes, partes = 1, acordes, rotulo }: {
  vozes: readonly Voz[]
  partes?: number
  acordes?: readonly { pulso: number; cifra: string }[]
  rotulo: string
}) {
  const batidas = Math.max(4, Math.ceil((Math.max(...vozes.flatMap(({ ataques }) => ataques)) + 0.01) / 4) * 4)
  const casas = Array.from({ length: batidas * partes }, (_, i) => i / partes)
  const perto = (a: number, b: number) => Math.abs(a - b) < 0.02
  const linhas = Array.from({ length: batidas / 4 }, (_, linha) => casas.slice(linha * 4 * partes, (linha + 1) * 4 * partes))
  return (
    <div className="grade-ritmo" role="img" aria-label={rotulo}>
      {linhas.map((linha, indice) => (
        <div key={indice} className="grade-compasso" style={{ gridTemplateColumns: `${vozes.length > 1 ? 'auto ' : ''}repeat(${linha.length}, minmax(0, 1fr))` }}>
          {acordes && linha.map((casa) => <b key={casa}>{acordes.find(({ pulso }) => perto(pulso, casa))?.cifra}</b>)}
          {vozes.map(({ nome, ataques, movimentos }, voz) => [
            vozes.length > 1 && <small key={`nome-${voz}`}>{nome}</small>,
            ...linha.map((casa) => {
              const ataque = ataques.findIndex((instante) => perto(instante, casa))
              return <span key={`${voz}-${casa}`} data-toca={ataque >= 0 || undefined} data-pulso={casa % 1 === 0 || undefined}>
                {ataque < 0 ? '' : movimentos ? (movimentos[ataque] === 'baixo' ? '↓' : '↑') : ''}
              </span>
            }),
          ])}
          {vozes.length > 1 && <small />}
          {linha.map((casa) => <small key={`n-${casa}`}>{casa % 1 === 0 ? casa % 4 + 1 : ''}</small>)}
        </div>
      ))}
    </div>
  )
}
