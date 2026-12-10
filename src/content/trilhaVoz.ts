export type AquecimentoVocal = 'sirene' | 'labios' | 'escala'

interface GuiaVoz {
  id: string
  titulo: string
  texto: string
  exercicio?: AquecimentoVocal
}

export const trilhaVoz: readonly GuiaVoz[] = [
  {
    id: 'respiracao', titulo: 'Respiração',
    texto: 'Inspire sem pressa, como antes de falar. Deixe o ar sair num “sss” curto e confortável. Faça uma pausa entre as vezes. Soltar o ar com calma já é suficiente.',
  },
  {
    id: 'postura', titulo: 'Postura',
    texto: 'Sinta os pés apoiados e deixe os joelhos livres. Solte os ombros e a mandíbula. Seu queixo pode ficar na altura de quando você conversa, mesmo quando a nota sobe.',
  },
  {
    id: 'sirene', titulo: 'Sirene suave', exercicio: 'sirene',
    texto: 'Ouça a direção do som. Depois deslize num “uu” leve, de baixo para cima e de volta. Faça um caminho pequeno. Se a altura apertar, encurte o movimento.',
  },
  {
    id: 'labios', titulo: 'Vibração de lábios', exercicio: 'labios',
    texto: 'Solte o ar para fazer um “brr” leve, como um motor bem baixinho. Experimente acompanhar as notas. Se os lábios ficarem tensos, faça o mesmo caminho num “mmm”.',
  },
  {
    id: 'escala', titulo: 'Escala de cinco notas', exercicio: 'escala',
    texto: 'Ouça a subida e a volta. Na próxima vez, acompanhe num “ma” leve. A referência encurta se sua extensão salva for pequena. Você pode cantar só as notas confortáveis.',
  },
  {
    id: 'afinacao', titulo: 'Afinação',
    texto: 'Ouça uma nota que esteja à vontade na sua voz. Comece devagar e fique alguns instantes nela. Use o afinador para observar se o som tende a subir ou descer. Dê mais de uma chance à sua escuta.',
  },
  {
    id: 'saude', titulo: 'Saúde vocal',
    texto: 'Faça pausas, beba água se sentir sede e evite empurrar o volume ou a altura. Pare se aparecer dor ou rouquidão. A prática no Sirène não substitui um professor de canto.',
  },
]
