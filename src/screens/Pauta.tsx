import type { Clave } from '../content/modelo'

const ordinais = ['primeira', 'segunda', 'terceira', 'quarta', 'quinta']
const graus = [0, 0, 1, 1, 2, 3, 3, 4, 4, 5, 5, 6]

const sustenidos = [1, 3, 6, 8, 10]

export function Pauta({ nota, clave = 'sol' }: { nota: number; clave?: Clave }) {
  // Na clave de fá, a mesma linha vale doze graus a menos.
  const grau = (Math.floor(nota / 12) - 5) * 7 + graus[nota % 12] + (clave === 'fa' ? 12 : 0)
  const altura = 126 - grau * 8
  const posicao = grau < 2 ? 'abaixo da pauta' : grau > 10 ? 'acima da pauta'
    : grau % 2 === 0 ? `na ${ordinais[(grau - 2) / 2]} linha, contada de baixo para cima`
    : `no ${Math.floor((grau - 1) / 2)}º espaço, contado de baixo para cima`
  const linhasExtras: number[] = []
  for (let linha = 126; linha <= altura; linha += 16) linhasExtras.push(linha)
  for (let linha = 30; linha >= altura; linha -= 16) linhasExtras.push(linha)

  return (
    <svg className="pauta" viewBox="0 0 260 150" role="img" aria-label={`Nota ${posicao}, ${sustenidos.includes(nota % 12) ? 'com sustenido, ' : ''}em clave de ${clave === 'sol' ? 'sol' : 'fá'}`}>
      <g stroke="currentColor" strokeWidth="1.5">
        {[46, 62, 78, 94, 110].map((y) => <line key={y} x1="17" y1={y} x2="243" y2={y} />)}
        {linhasExtras.map((y) => <line key={y} x1="126" y1={y} x2="164" y2={y} />)}
      </g>
      {clave === 'sol'
        ? <path d="M48 124c7 9 19 5 20-5c2-13-17-67-12-92c1-7 6-18 9-16c7 5 8 17 2 28c-10 19-38 28-39 50c-1 17 14 28 32 21c13-5 14-22 4-29c-6-5-16-2-19 4c-2 5 0 10 4 11" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" />
        : <path d="M22 106c0-16 20-17 19-3-1 10-9 16-18 20m26-27h1m-1 8h1" transform="translate(-10 -138) scale(2)" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />}
      {sustenidos.includes(nota % 12) && <text x="112" y={altura + 7} fontSize="24" fill="currentColor">♯</text>}
      <ellipse cx="145" cy={altura} rx="10" ry="7" transform={`rotate(-18 145 ${altura})`} fill="currentColor" />
      <line x1={altura < 78 ? 136 : 154} x2={altura < 78 ? 136 : 154} y1={altura}
        y2={altura < 78 ? altura + 33 : altura - 33} stroke="currentColor" strokeWidth="2" />
    </svg>
  )
}
