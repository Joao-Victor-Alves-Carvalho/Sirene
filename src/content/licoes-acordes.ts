import type { Licao } from './modelo'

export const licoesFinais: readonly Licao[] = [
  {
    id: 'acordes-maiores-e-menores', titulo: 'Acordes maiores e menores', habilidade: 'ouvido.acorde',
    paginas: [
      {
        titulo: 'Três notas juntas',
        texto: 'Comece pelo dó. Escolha dó, mi e sol e toque as três notas juntas. Você tem dó maior. A distância do dó ao mi é de quatro semitons, e a distância do dó ao sol é de sete.',
        exemplos: [{ rotulo: 'Ouvir dó maior', passos: [{ notas: [60, 64, 67], duracao: 1.2 }] }],
      },
      {
        titulo: 'Uma única tecla de diferença',
        texto: 'Agora troque mi por mi bemol, a tecla preta imediatamente antes de mi. Com dó, mi bemol e sol, você forma dó menor. Algumas pessoas ouvem o maior como mais aberto e o menor como mais recolhido. Use essa impressão se ajudar e repare na nota que mudou.',
        exemplos: [
          { rotulo: 'Ouvir dó menor', passos: [{ notas: [60, 63, 67], duracao: 1.2 }] },
          { rotulo: 'Comparar maior e menor', passos: [
            { notas: [60, 64, 67], duracao: 1 }, { notas: [60, 63, 67], tempo: 1.3, duracao: 1 },
          ] },
        ],
      },
    ],
    praticas: [
      {
        id: 'acorde-ouvir-menor', tipo: 'escolha', habilidade: 'ouvido.acorde',
        pergunta: 'Ouça o acorde nas três notas juntas. Ele é maior ou menor?',
        opcoes: ['Maior', 'Menor'], resposta: 'Menor',
        exemplo: { rotulo: 'Ouvir o acorde', passos: [{ notas: [62, 65, 69], duracao: 1.2 }] },
        respostaSonora: { rotulo: 'Comparar ré maior e ré menor', passos: [
          { notas: [62, 66, 69], duracao: 1.0 }, { notas: [62, 65, 69], tempo: 1.3, duracao: 1.0 },
        ] },
        explicacao: 'Você ouviu ré menor. A nota do meio é fá, três semitons acima do ré.',
      },
      {
        id: 'acorde-do-maior', tipo: 'acorde', habilidade: 'ouvido.acorde',
        pergunta: 'Monte um acorde de dó maior. Se usar MIDI, toque as três notas juntas.',
        resposta: [60, 64, 67], qualidade: 'maior',
        explicacao: 'Dó, mi e sol formam dó maior. Dá para tocar as mesmas notas em outra ordem e em outras oitavas.',
      },
    ],
  },
  {
    id: 'ouvir-como-musico', titulo: 'Ouvir como músico', habilidade: 'ouvido.escuta-guiada',
    paginas: [
      {
        titulo: 'Mude o que você escuta',
        texto: 'Escolha uma faixa sua no Acervo. Na primeira escuta, acompanhe a pulsação. Depois, ouça de novo e preste atenção ao que volta, como uma frase cantada ou um riff.',
        exemplos: [{
          rotulo: 'Ouvir dois compassos com o primeiro pulso em destaque',
          passos: Array.from({ length: 8 }, (_, indice) => ({
            notas: [indice % 4 === 0 ? 79 : 67], tempo: indice * 0.55, duracao: 0.13,
          })),
        }],
      },
    ],
    praticas: [
      {
        id: 'escuta-pulso-e-repeticao', tipo: 'escuta', habilidade: 'ouvido.escuta-guiada',
        pergunta: 'O que você percebe na sua faixa?',
        passos: [
          'Encontrei um pulso que consigo marcar por alguns segundos.',
          'Agrupei os pulsos e contei dois compassos. Testei grupos de quatro ou de três.',
          'Ouvi uma frase, um motivo ou uma parte inteira voltar.',
        ],
        explicacao: 'Se algum detalhe ainda estiver escondido, volte alguns segundos e escolha só um elemento para ouvir nessa passagem.',
      },
    ],
  },
]
