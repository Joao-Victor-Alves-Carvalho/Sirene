interface RecursoBeta {
  id: string
  nome: string
  ligadoPorPadrao: boolean
}

export const recursosBeta: readonly RecursoBeta[] = [
  { id: 'inicio-guiado', nome: 'Sessão e habilidades no Início', ligadoPorPadrao: true },
  { id: 'acervo', nome: 'Acervo', ligadoPorPadrao: true },
  { id: 'modo-tocar', nome: 'Modo Tocar', ligadoPorPadrao: true },
  { id: 'repertorio-midi', nome: 'Importar partituras no modo Tocar', ligadoPorPadrao: true },
  { id: 'modo-cascata', nome: 'Visualização Cascata', ligadoPorPadrao: true },
  { id: 'tocar-progressoes', nome: 'Progressões de acordes no modo Tocar', ligadoPorPadrao: true },
  { id: 'estudo-fundamentos', nome: 'Trilha Fundamentos', ligadoPorPadrao: true },
  { id: 'estudo-percursos', nome: 'Percursos de teclado, violão e teoria', ligadoPorPadrao: true },
  { id: 'pratica-livre', nome: 'Prática livre', ligadoPorPadrao: true },
  { id: 'repertorio-pessoal', nome: 'Repertório pessoal', ligadoPorPadrao: true },
  { id: 'afinador-voz', nome: 'Afinador de Voz', ligadoPorPadrao: true },
  { id: 'voz-sustentar', nome: 'Sustente a nota', ligadoPorPadrao: true },
  { id: 'voz-extensao', nome: 'Extensão vocal', ligadoPorPadrao: true },
  { id: 'voz-cantar', nome: 'Cantar melodias', ligadoPorPadrao: true },
  { id: 'voz-eco', nome: 'Eco', ligadoPorPadrao: true },
  { id: 'voz-trilha', nome: 'Trilha de Voz', ligadoPorPadrao: true },
  { id: 'teclado-midi', nome: 'Teclado MIDI', ligadoPorPadrao: true },
  { id: 'layout-tablet', nome: 'Layout para tablet e prática em tela cheia', ligadoPorPadrao: true },
  { id: 'caderno', nome: 'Caderno de letras e cifras', ligadoPorPadrao: true },
  { id: 'acervo-compartilhar', nome: 'Receber áudios pelo menu Compartilhar', ligadoPorPadrao: true },
  { id: 'acervo-reprodutor', nome: 'Novo reprodutor do Acervo', ligadoPorPadrao: true },
  { id: 'acervo-estudo', nome: 'Ferramentas de estudo do Acervo', ligadoPorPadrao: true },
]

export function betaAtivo(id: string, ajustes: Record<string, unknown>): boolean {
  const recurso = recursosBeta.find((item) => item.id === id)
  if (!recurso) return false

  const preferencia = ajustes[id]
  return typeof preferencia === 'boolean' ? preferencia : recurso.ligadoPorPadrao
}
