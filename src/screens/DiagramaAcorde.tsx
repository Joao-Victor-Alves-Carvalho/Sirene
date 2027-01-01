import { descreverForma, type FormaViolao } from '../lib/violao'

const CASAS = 4

/** Desenho de acorde: cordas em pé, da sexta à primeira, com o dedo escrito em cada bolinha. */
export function DiagramaAcorde({ forma, cifra }: { forma: FormaViolao; cifra?: string }) {
  const { casas, dedos } = forma
  const presas = casas.filter((casa): casa is number => casa !== null && casa > 0)
  const primeira = Math.max(...presas, 0) <= CASAS ? 1 : Math.min(...presas)
  const x = (corda: number) => 30 + corda * 18
  const y = (casa: number) => 34 + (casa - primeira + 0.5) * 24
  // O indicador que aperta mais de uma corda na mesma casa é desenhado como pestana.
  const doIndicador = casas.flatMap((casa, corda) => dedos?.[corda] === 1 && casa ? [{ casa, corda }] : [])
  const pestana = doIndicador.length > 1 && doIndicador.every(({ casa }) => casa === doIndicador[0].casa) ? doIndicador : undefined
  return (
    <figure className="diagrama-acorde">
      <svg viewBox="0 0 138 140" role="img" aria-label={`${cifra ? `${cifra}: ` : ''}${descreverForma(forma)}`}>
        <g stroke="currentColor" strokeWidth="1">
          {casas.map((_, corda) => <path key={corda} d={`M${x(corda)} 34V130`} strokeWidth={1.9 - corda * 0.18} />)}
          {Array.from({ length: CASAS + 1 }, (_, i) => <path key={i} d={`M30 ${34 + i * 24}H120`} strokeWidth={i === 0 && primeira === 1 ? 4 : 1} />)}
        </g>
        {primeira > 1 && <text x="2" y={y(primeira) + 4} fontSize="12">{primeira}ª</text>}
        {casas.map((casa, corda) => (casa === null || casa === 0) &&
          <text key={corda} x={x(corda)} y="22" textAnchor="middle" fontSize="13">{casa === null ? '×' : '0'}</text>)}
        {pestana && <rect className="dedo-acorde" x={x(pestana[0].corda) - 8} y={y(pestana[0].casa) - 8}
          width={(pestana.at(-1)!.corda - pestana[0].corda) * 18 + 16} height="16" rx="8" />}
        {casas.map((casa, corda) => casa ? (
          <g key={corda}>
            <circle className="dedo-acorde" cx={x(corda)} cy={y(casa)} r="8" />
            {dedos?.[corda] && <text className="numero-dedo" x={x(corda)} y={y(casa) + 4} textAnchor="middle" fontSize="11">{dedos[corda]}</text>}
          </g>
        ) : null)}
      </svg>
      {cifra && <figcaption>{cifra}</figcaption>}
    </figure>
  )
}
