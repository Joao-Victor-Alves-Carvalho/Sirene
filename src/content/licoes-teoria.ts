import type { Habilidade, Licao } from './modelo'

export const habilidadesTeoria: readonly Habilidade[] = [
  { id: 'ritmo.subdivisao', nome: 'Compasso e subdivisão' },
  { id: 'teoria.escala-menor', nome: 'Escala menor' },
  { id: 'teoria.campo-harmonico', nome: 'Campo harmônico' },
  { id: 'teoria.funcoes', nome: 'Repouso e tensão' },
  { id: 'criacao.forma', nome: 'Motivo e forma' },
  { id: 'criacao.registro', nome: 'Registro de composições' },
]

const acordes = (sequencia: readonly (readonly number[])[]) => sequencia.map((notas, i) => ({ notas, tempo: i * 1.1, duracao: 0.95 }))

export const licoesRitmoEEscalas: readonly Licao[] = [
  {
    id: 'compasso-e-subdivisao', titulo: 'Compasso e subdivisão', habilidade: 'ritmo.subdivisao',
    paginas: [
      {
        titulo: 'Pulsos em grupos',
        texto: 'Compasso é o grupo que se repete. Em 4/4, o primeiro de cada quatro pulsos é o mais forte. Em 3/4, o primeiro de cada três. Em 6/8, você sente dois pulsos, e cada um se divide em três partes.',
        exemplos: [
          { rotulo: 'Ouvir grupos de quatro', passos: Array.from({ length: 8 }, (_, i) => ({ notas: [i % 4 ? 67 : 79], tempo: i * 0.6, duracao: 0.13 })) },
          { rotulo: 'Ouvir grupos de três', passos: Array.from({ length: 6 }, (_, i) => ({ notas: [i % 3 ? 67 : 79], tempo: i * 0.6, duracao: 0.13 })) },
        ],
      },
      {
        titulo: 'Dentro do pulso',
        texto: 'Um pulso dividido em duas partes iguais dá colcheias. Conte “um e dois e”. Em quatro partes, são semicolcheias. Em três, tercinas. O pulso não muda de velocidade, só a quantidade de sons dentro dele.',
        exemplos: [{ rotulo: 'Ouvir uma, duas, três e quatro partes', passos: [1, 2, 3, 4].flatMap((partes, pulso) =>
          Array.from({ length: partes }, (_, i) => ({ notas: [i ? 67 : 79], tempo: (pulso + i / partes) * 0.9, duracao: 0.12 }))) }],
      },
    ],
    praticas: [
      {
        id: 'subdivisao-colcheias', tipo: 'ritmo', habilidade: 'ritmo.subdivisao', bpm: 66, pulso: [0, 0.5, 1, 2, 2.5, 3], acompanhar: false, partes: 2,
        pergunta: 'Ouça e repita: dois toques no primeiro e no terceiro pulsos, um no segundo e no quarto.',
        explicacao: 'Um-e, dois, três-e, quatro.',
      },
      {
        id: 'subdivisao-pontuada', tipo: 'ritmo', habilidade: 'ritmo.subdivisao', bpm: 66, pulso: [0, 1.5, 2, 3], acompanhar: false, partes: 2,
        pergunta: 'Aqui o segundo toque entra no “e” do dois.',
        explicacao: 'O primeiro som dura um pulso e meio. Conte “um e dois E três”.',
      },
      {
        id: 'subdivisao-tercina', tipo: 'ritmo', habilidade: 'ritmo.subdivisao', bpm: 60, pulso: [0, 1 / 3, 2 / 3, 1, 2, 3], acompanhar: false, partes: 3,
        pergunta: 'Encaixe três toques iguais no primeiro pulso e um em cada um dos outros.',
        explicacao: 'Os três toques da tercina têm a mesma distância entre si.',
      },
      {
        id: 'subdivisao-seis-por-oito', tipo: 'escolha', habilidade: 'ritmo.subdivisao',
        pergunta: 'Quantos pulsos você sente em cada compasso de 6/8?', opcoes: ['Dois', 'Três', 'Seis'], resposta: 'Dois',
        explicacao: 'São seis colcheias reunidas em dois grupos de três. Cada grupo é um pulso.',
      },
    ],
    continuar: [{ rotulo: 'Praticar ritmos novos', destino: '#pratica/ritmo' }, { rotulo: 'Abrir o metrônomo', destino: '#pratica/metronomo' }],
  },
  {
    id: 'escala-menor', titulo: 'A escala menor', habilidade: 'teoria.escala-menor',
    paginas: [
      {
        titulo: 'As mesmas teclas, outra casa',
        texto: 'Toque só as brancas de lá a lá e você tem a escala de lá menor natural. Ela usa as notas de dó maior, mas o repouso fica no lá. Por isso dó maior e lá menor são tons relativos.',
        exemplos: [{ rotulo: 'Ouvir a escala de lá menor', passos: [57, 59, 60, 62, 64, 65, 67, 69].map((nota) => ({ notas: [nota] })) }],
      },
      {
        titulo: 'O caminho dela',
        texto: 'A menor natural segue a ordem tom, semitom, tom, tom, semitom, tom, tom. Para achar a relativa de um tom maior, desça três semitons.',
      },
    ],
    praticas: [
      {
        id: 'escala-menor-tocar', tipo: 'notas', habilidade: 'teoria.escala-menor', resposta: [57, 59, 60, 62, 64],
        pergunta: 'Toque as cinco primeiras notas de lá menor, a partir do lá 3.',
        explicacao: 'Lá, si, dó, ré, mi. O semitom aparece logo depois da segunda nota.',
      },
      {
        id: 'escala-menor-relativa', tipo: 'escolha', habilidade: 'teoria.escala-menor',
        pergunta: 'Qual é a relativa menor de sol maior?', opcoes: ['Mi menor', 'Lá menor', 'Ré menor'], resposta: 'Mi menor',
        explicacao: 'Três semitons abaixo de sol está o mi. Os dois tons têm um fá sustenido.',
      },
    ],
    continuar: [{ rotulo: 'Improvisar em tom menor', destino: '#pratica/improviso' }],
  },
]

export const licoesHarmonia: readonly Licao[] = [
  {
    id: 'campo-harmonico', titulo: 'O campo harmônico', habilidade: 'teoria.campo-harmonico',
    paginas: [
      {
        titulo: 'Um acorde em cada nota',
        texto: 'Monte uma tríade sobre cada nota da escala maior, usando só notas dela. Os graus I, IV e V saem maiores. Os graus ii, iii e vi saem menores. O vii° sai diminuto. Essa ordem é a mesma em qualquer tom maior.',
        exemplos: [{ rotulo: 'Ouvir os sete acordes de dó', passos: acordes([
          [60, 64, 67], [62, 65, 69], [64, 67, 71], [65, 69, 72], [67, 71, 74], [69, 72, 76], [71, 74, 77],
        ]) }],
      },
      {
        titulo: 'Por que usar números',
        texto: 'Em dó, I, V, vi e IV são C, G, Am e F. Em sol, são G, D, Em e C. O número guarda a relação entre os acordes, e assim você muda sua música de tom sem reescrevê-la.',
      },
    ],
    praticas: [
      {
        id: 'campo-sexto-grau', tipo: 'escolha', habilidade: 'teoria.campo-harmonico',
        pergunta: 'Em dó maior, qual é o acorde do sexto grau?', opcoes: ['Am', 'A', 'F'], resposta: 'Am',
        respostaSonora: { rotulo: 'Ouvir o acorde', passos: [{ notas: [57, 60, 64], duracao: 1.2 }] },
        explicacao: 'A sexta nota é lá, e o sexto grau de um tom maior é sempre menor.',
      },
      {
        id: 'campo-sol', tipo: 'escolha', habilidade: 'teoria.campo-harmonico',
        pergunta: 'Em sol maior, quais são os graus I, IV e V?', opcoes: ['G, C e D', 'G, B e D', 'G, C e E'], resposta: 'G, C e D',
        explicacao: 'Conte a partir de sol: sol é 1, dó é 4 e ré é 5.',
      },
      {
        id: 'campo-quarto-grau', tipo: 'acorde', habilidade: 'teoria.campo-harmonico', resposta: [65, 69, 72], qualidade: 'maior',
        pergunta: 'Monte o quarto grau de dó maior.',
        explicacao: 'A quarta nota é fá. Fá, lá e dó formam fá maior.',
      },
      {
        id: 'campo-segundo-grau', tipo: 'acorde', habilidade: 'teoria.campo-harmonico', resposta: [62, 65, 69], qualidade: 'menor',
        pergunta: 'Monte o segundo grau de dó maior.',
        explicacao: 'A segunda nota é ré. Ré, fá e lá formam ré menor.',
      },
    ],
    continuar: [{ rotulo: 'Tocar progressões', destino: '#tocar/progressao-i-v-vi-iv' }],
  },
  {
    id: 'repouso-e-tensao', titulo: 'Repouso e tensão', habilidade: 'teoria.funcoes',
    paginas: [
      {
        titulo: 'Sair e voltar',
        texto: 'O I soa como chegada. O IV e o ii se afastam dele. O V e o vii° criam tensão e pedem a volta. Com esses três gestos, você decide se uma parte termina ou continua.',
        exemplos: [
          { rotulo: 'Ouvir sair e voltar', passos: acordes([[60, 64, 67], [60, 65, 69], [59, 62, 67], [60, 64, 67]]) },
          { rotulo: 'Ouvir parar na tensão', passos: acordes([[60, 64, 67], [60, 65, 69], [59, 62, 67]]) },
        ],
      },
    ],
    praticas: [
      {
        id: 'funcao-tensao', tipo: 'escolha', habilidade: 'teoria.funcoes',
        pergunta: 'Esta sequência termina em repouso ou em tensão?', opcoes: ['Em repouso', 'Em tensão'], resposta: 'Em tensão',
        exemplo: { rotulo: 'Ouvir a sequência', passos: acordes([[55, 59, 62], [55, 60, 64], [54, 57, 62]]) },
        respostaSonora: { rotulo: 'Ouvir a volta', passos: acordes([[55, 59, 62], [55, 60, 64], [54, 57, 62], [55, 59, 62]]) },
        explicacao: 'Ela para no V de sol maior. Ouça como a volta ao I resolve.',
      },
      {
        id: 'funcao-repouso', tipo: 'escolha', habilidade: 'teoria.funcoes',
        pergunta: 'E esta, termina em repouso ou em tensão?', opcoes: ['Em repouso', 'Em tensão'], resposta: 'Em repouso',
        exemplo: { rotulo: 'Ouvir a sequência', passos: acordes([[60, 65, 69], [62, 65, 70], [60, 64, 67], [60, 65, 69]]) },
        explicacao: 'Em fá maior, a sequência faz I, IV, V e volta ao I.',
      },
      {
        id: 'funcao-montar-v', tipo: 'acorde', habilidade: 'teoria.funcoes', resposta: [67, 71, 74], qualidade: 'maior',
        pergunta: 'Monte o acorde que cria tensão em dó maior e pede a volta ao I. É o quinto grau.',
        explicacao: 'Sol, si e ré. O si está a um semitom do dó e puxa para ele.',
      },
    ],
    continuar: [{ rotulo: 'Tocar sair e voltar', destino: '#tocar/progressao-i-iv-v-i' }],
  },
]

export const licoesCriacao: readonly Licao[] = [
  {
    id: 'motivo-e-forma', titulo: 'Motivo e forma', habilidade: 'criacao.forma',
    paginas: [
      {
        titulo: 'Uma ideia pequena rende',
        texto: 'Motivo é um desenho curto que o ouvido reconhece, às vezes com três notas. Repita-o, leve-o para outra altura ou mude só o ritmo. O que volta dá unidade, e o que muda mantém o interesse.',
        exemplos: [
          { rotulo: 'Ouvir o motivo', passos: [60, 64, 62].map((nota) => ({ notas: [nota] })) },
          { rotulo: 'Ouvir o motivo caminhando', passos: [60, 64, 62, 62, 65, 64, 64, 67, 65].map((nota) => ({ notas: [nota] })) },
        ],
      },
      {
        titulo: 'Partes com nomes',
        texto: 'Chame de A a primeira parte e de B a parte que contrasta. A A B A mostra a ideia, repete, muda de ares e volta. Verso e refrão fazem A B A B. Nomear as partes ajuda a praticar uma de cada vez.',
      },
    ],
    praticas: [
      {
        id: 'forma-transpor-motivo', tipo: 'notas', habilidade: 'criacao.forma', resposta: [64, 67, 65],
        pergunta: 'O motivo ré, fá, mi começa no ré 4. Toque-o uma nota acima, dentro da escala de dó maior.',
        explicacao: 'Mi, sol, fá. O desenho é o mesmo, começando no grau seguinte.',
      },
      {
        id: 'forma-roteiro', tipo: 'roteiro', habilidade: 'criacao.forma',
        pergunta: 'Escolha um motivo seu e desenvolva.',
        passos: [
          'Toquei um motivo de três a cinco notas duas vezes iguais.',
          'Levei o motivo para outra altura ou mudei o ritmo dele.',
          'Criei uma parte B que contrasta e voltei para a parte A.',
        ],
        atalhos: [{ rotulo: 'Ligar uma base', destino: '#pratica/improviso' }],
        explicacao: 'Se a parte B demorar a aparecer, mude só uma coisa: o registro, o acorde de início ou a quantidade de notas.',
      },
    ],
  },
  {
    id: 'registrar-composicao', titulo: 'Registre o que você inventou', habilidade: 'criacao.registro',
    paginas: [
      {
        titulo: 'Primeiro o som',
        texto: 'Grave a ideia no celular antes de escrever. Depois leve o áudio para o Acervo. Lá você repete um trecho em loop e diminui a velocidade para anotar com calma.',
      },
      {
        titulo: 'Depois o papel',
        texto: 'Escreva a cifra e a letra no Caderno. Se usar um editor de partituras, exporte em MusicXML ou MIDI e importe no Tocar para praticar com a Cascata e a Pauta. No Repertório, uma ficha junta tudo com as partes, o andamento e o que ainda está difícil.',
      },
    ],
    praticas: [
      {
        id: 'registro-roteiro', tipo: 'roteiro', habilidade: 'criacao.registro',
        pergunta: 'Registre uma ideia sua.',
        passos: [
          'Gravei a ideia, mesmo incompleta.',
          'Anotei os acordes ou as notas principais.',
          'Criei uma ficha com o nome e as partes da música.',
        ],
        atalhos: [
          { rotulo: 'Abrir o Caderno', destino: '#caderno' }, { rotulo: 'Abrir o Acervo', destino: '#acervo' },
          { rotulo: 'Criar a ficha', destino: '#repertorio/nova' },
        ],
        explicacao: 'Um registro simples feito hoje vale mais que um completo que ficou para depois.',
      },
    ],
  },
]
