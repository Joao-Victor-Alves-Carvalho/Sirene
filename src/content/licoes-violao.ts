import { formaPelaCifra } from '../lib/acordes'
import { cordasSoltas, notasDaForma } from '../lib/violao'
import type { Habilidade, Licao } from './modelo'

export const habilidadesViolao: readonly Habilidade[] = [
  { id: 'violao.cordas', nome: 'Cordas soltas' },
  { id: 'violao.braco', nome: 'Notas no braço' },
  { id: 'violao.acordes-abertos', nome: 'Acordes abertos' },
  { id: 'violao.batida', nome: 'Batida' },
  { id: 'violao.trocas', nome: 'Troca de acordes' },
  { id: 'violao.dedilhado', nome: 'Dedilhado' },
  { id: 'violao.formas-moveis', nome: 'Pestana e formas móveis' },
  { id: 'criacao.violao', nome: 'Criação no violão' },
]

const desenho = (...cifras: string[]) => cifras.map((cifra) => ({ cifra, forma: formaPelaCifra(cifra) }))
const ouvirAcordes = (rotulo: string, ...cifras: string[]) => ({
  rotulo, timbre: 'corda' as const,
  passos: cifras.flatMap((cifra, i) => notasDaForma(formaPelaCifra(cifra).casas).map((nota, corda) => ({
    notas: [nota], tempo: i * 1.5 + corda * 0.03, duracao: 1.3,
  }))),
})
const ouvirNotas = (rotulo: string, notas: readonly number[]) => ({
  rotulo, timbre: 'corda' as const, passos: notas.map((nota) => ({ notas: [nota], duracao: 0.58 })),
})

export const licoesViolao: readonly Licao[] = [
  {
    id: 'violao-conhecer', titulo: 'As seis cordas', habilidade: 'violao.cordas',
    paginas: [
      {
        titulo: 'Da mais grossa para a mais fina',
        texto: 'A primeira corda é a mais fina e a sexta é a mais grossa. Com o violão no colo, a sexta fica mais perto do seu rosto. Da sexta para a primeira, elas são mi, lá, ré, sol, si e mi.',
        exemplos: [ouvirNotas('Ouvir as seis cordas soltas', cordasSoltas)],
      },
      {
        titulo: 'Afine antes de tocar',
        texto: 'Cordas desafinadas confundem o ouvido. Toque uma corda de cada vez e ajuste até o afinador mostrar o centro. Se passou do ponto, solte um pouco e volte subindo, porque a corda segura melhor assim.',
      },
      {
        titulo: 'As mãos',
        texto: 'Uma mão aperta as cordas e a outra toca. Aperte com a ponta do dedo, perto do traste e sem ficar em cima dele, com o polegar solto atrás do braço. As pontas dos dedos ficam sensíveis no começo, então faça pausas. Dor no punho é sinal para parar.',
      },
    ],
    praticas: [
      {
        id: 'violao-cordas-quarta', tipo: 'escolha', habilidade: 'violao.cordas',
        pergunta: 'Qual é o nome da quarta corda?', opcoes: ['Ré', 'Lá', 'Sol'], resposta: 'Ré',
        respostaSonora: ouvirNotas('Ouvir a quarta corda', [50]),
        explicacao: 'Da sexta para a primeira: mi, lá, ré, sol, si, mi. A quarta é ré.',
      },
      {
        id: 'violao-cordas-soltas', tipo: 'notas', habilidade: 'violao.cordas', instrumento: 'violao', resposta: cordasSoltas,
        pergunta: 'Toque as seis cordas soltas, da sexta para a primeira.',
        explicacao: 'Mi, lá, ré, sol, si, mi. No violão, abafe uma corda antes de tocar a próxima para o microfone ouvir melhor.',
      },
    ],
    continuar: [{ rotulo: 'Afinar o violão', destino: '#pratica/afinador' }],
  },
  {
    id: 'violao-casas', titulo: 'Cada casa é um semitom', habilidade: 'violao.braco',
    paginas: [
      {
        titulo: 'Subir pelo braço',
        texto: 'Cada casa na direção do corpo do violão sobe um semitom. Na sexta corda, a solta é mi, a casa 1 é fá, a casa 2 é fá sustenido e a casa 3 é sol.',
        exemplos: [ouvirNotas('Ouvir da corda solta à casa 3', [40, 41, 42, 43])],
      },
      {
        titulo: 'A mesma nota em dois lugares',
        texto: 'A casa 5 de uma corda soa igual à corda de baixo solta. Há uma exceção: na terceira corda, a nota da segunda solta está na casa 4.',
        exemplos: [ouvirNotas('Ouvir o lá na casa 5 da sexta e na quinta solta', [45, 45])],
      },
    ],
    praticas: [
      {
        id: 'violao-braco-semitons', tipo: 'notas', habilidade: 'violao.braco', instrumento: 'violao', resposta: [41, 42, 43],
        pergunta: 'Na sexta corda, toque as casas 1, 2 e 3, nessa ordem.',
        explicacao: 'Fá, fá sustenido, sol. Use os dedos 1, 2 e 3, um para cada casa.',
      },
      {
        id: 'violao-braco-do', tipo: 'notas', habilidade: 'violao.braco', instrumento: 'violao', resposta: [48],
        pergunta: 'Encontre o dó na quinta corda.',
        explicacao: 'A quinta solta é lá. Três semitons acima, na casa 3, está o dó.',
      },
      {
        id: 'violao-braco-excecao', tipo: 'escolha', habilidade: 'violao.braco',
        pergunta: 'Em que casa da terceira corda está a mesma nota da segunda corda solta?',
        opcoes: ['Casa 3', 'Casa 4', 'Casa 5'], resposta: 'Casa 4',
        respostaSonora: ouvirNotas('Ouvir as duas', [59, 59]),
        explicacao: 'De sol a si são quatro semitons, então a nota está na casa 4.',
      },
    ],
    continuar: [{ rotulo: 'Ler notas no violão', destino: '#pratica/leitura' }],
  },
  {
    id: 'violao-primeiros-acordes', titulo: 'Os primeiros acordes', habilidade: 'violao.acordes-abertos',
    paginas: [
      {
        titulo: 'Como ler o desenho',
        texto: 'Cada linha em pé é uma corda, com a sexta à esquerda. A linha grossa em cima é a pestana do violão. O número na bolinha é o dedo: 1 é o indicador e 4 é o mínimo. O zero marca corda solta e o X marca corda que não toca.',
        formas: desenho('Em', 'Am'),
        exemplos: [ouvirAcordes('Ouvir Em', 'Em'), ouvirAcordes('Ouvir Am', 'Am')],
      },
      {
        titulo: 'Uma forma que muda de corda',
        texto: 'E e Am têm o mesmo desenho, uma corda para o lado. Monte o E, levante a mão sem desmanchar os dedos e pouse no Am.',
        formas: desenho('E', 'Am'),
        exemplos: [ouvirAcordes('Ouvir E e depois Am', 'E', 'Am')],
      },
      {
        titulo: 'Três acordes para muitas músicas',
        texto: 'Com G, C e D você já acompanha muita coisa em sol maior. Monte um de cada vez e toque corda por corda. Se uma corda ficar muda, ajuste o dedo que está encostando nela.',
        formas: desenho('G', 'C', 'D'),
        exemplos: [ouvirAcordes('Ouvir G, C e D', 'G', 'C', 'D')],
      },
    ],
    praticas: [
      {
        id: 'violao-desenho-em', tipo: 'escolha', habilidade: 'violao.acordes-abertos', diagrama: formaPelaCifra('Em'),
        pergunta: 'Que acorde está desenhado?', opcoes: ['Em', 'E', 'Am'], resposta: 'Em',
        respostaSonora: ouvirAcordes('Ouvir Em', 'Em'),
        explicacao: 'O Em usa só dois dedos, na casa 2 da quinta e da quarta cordas. O E tem um dedo a mais, na casa 1 da terceira.',
      },
      {
        id: 'violao-desenho-c', tipo: 'escolha', habilidade: 'violao.acordes-abertos', diagrama: formaPelaCifra('C'),
        pergunta: 'E este, qual é?', opcoes: ['C', 'G', 'D'], resposta: 'C',
        respostaSonora: ouvirAcordes('Ouvir C', 'C'),
        explicacao: 'No C, os dedos descem em escada da casa 3 à casa 1, e a sexta corda não toca.',
      },
      {
        id: 'violao-em-limpo', tipo: 'notas', habilidade: 'violao.acordes-abertos', instrumento: 'violao', diagrama: formaPelaCifra('Em'),
        resposta: notasDaForma(formaPelaCifra('Em').casas),
        pergunta: 'Monte o Em e toque corda por corda, da sexta para a primeira.',
        explicacao: 'Mi, si, mi, sol, si, mi. Quando as seis soam limpas, o acorde está bem montado.',
      },
      {
        id: 'violao-c-limpo', tipo: 'notas', habilidade: 'violao.acordes-abertos', instrumento: 'violao', diagrama: formaPelaCifra('C'),
        resposta: notasDaForma(formaPelaCifra('C').casas),
        pergunta: 'Monte o C e toque corda por corda, da quinta para a primeira.',
        explicacao: 'Dó, mi, sol, dó, mi. Curve os dedos para a terceira e a primeira cordas soarem soltas.',
      },
    ],
    continuar: [{ rotulo: 'Consultar outros acordes', destino: '#pratica/acordes' }],
  },
  {
    id: 'violao-batida', titulo: 'A mão que não para', habilidade: 'violao.batida',
    paginas: [
      {
        titulo: 'Um pêndulo',
        texto: 'A mão desce nos pulsos e sobe entre eles, sempre no mesmo movimento. Quando o ritmo pede silêncio, ela passa pelas cordas sem tocar e continua. Por isso a batida não atrasa.',
      },
      {
        titulo: 'Conte em voz alta',
        texto: 'Diga “um e dois e três e quatro e”. Os números descem e o “e” sobe. Abafe as cordas com a outra mão para ouvir só o ritmo e deixe os acordes para depois.',
      },
    ],
    praticas: [
      {
        id: 'violao-batida-pulsos', tipo: 'ritmo', habilidade: 'violao.batida', bpm: 72, pulso: [0, 1, 2, 3], acompanhar: true,
        movimentos: ['baixo', 'baixo', 'baixo', 'baixo'], partes: 2,
        pergunta: 'Só para baixo, uma vez em cada pulso.',
        explicacao: 'A mão sobe em silêncio entre uma descida e outra.',
      },
      {
        id: 'violao-batida-sobe', tipo: 'ritmo', habilidade: 'violao.batida', bpm: 66, pulso: [0, 1, 1.5, 2, 3, 3.5], acompanhar: false,
        movimentos: ['baixo', 'baixo', 'cima', 'baixo', 'baixo', 'cima'], partes: 2,
        pergunta: 'Agora suba depois do dois e depois do quatro.',
        explicacao: 'Baixo, baixo-cima, baixo, baixo-cima. O movimento da mão continua igual ao anterior.',
      },
      {
        id: 'violao-batida-contratempo', tipo: 'ritmo', habilidade: 'violao.batida', bpm: 66, pulso: [0, 1, 1.5, 2.5, 3, 3.5], acompanhar: false,
        movimentos: ['baixo', 'baixo', 'cima', 'cima', 'baixo', 'cima'], partes: 2,
        pergunta: 'No três, a mão desce sem tocar. Toque na subida.',
        explicacao: 'O silêncio no três dá o balanço. A descida acontece, só não encosta nas cordas.',
      },
    ],
    continuar: [{ rotulo: 'Praticar outros ritmos', destino: '#pratica/ritmo' }],
  },
  {
    id: 'violao-trocas', titulo: 'Troque sem parar', habilidade: 'violao.trocas',
    paginas: [
      {
        titulo: 'Dedos que ficam',
        texto: 'De C para Am, os dedos 1 e 2 ficam onde estão. Só o dedo 3 sai da quinta corda e vai para a terceira. Antes de trocar qualquer par de acordes, procure o dedo que não precisa se mexer.',
        formas: desenho('C', 'Am'),
        exemplos: [ouvirAcordes('Ouvir C e depois Am', 'C', 'Am')],
      },
      {
        titulo: 'A mão direita manda no tempo',
        texto: 'Se o acorde não ficar pronto, toque o que der e siga. Parar para arrumar os dedos ensina a parar. Num andamento lento, a troca cabe.',
      },
    ],
    praticas: [
      {
        id: 'violao-trocas-tempo', tipo: 'ritmo', habilidade: 'violao.trocas', bpm: 60, pulso: [0, 1, 2, 3, 4, 5, 6, 7], acompanhar: true,
        movimentos: Array.from({ length: 8 }, () => 'baixo' as const), acordes: [{ pulso: 0, cifra: 'C' }, { pulso: 4, cifra: 'Am' }],
        pergunta: 'Toque quatro vezes em C e quatro em Am, sem parar entre eles. Marque na tela cada batida ou peça para alguém marcar.',
        explicacao: 'O acorde muda no quinto toque. Solte o quarto um pouco antes para ter tempo de trocar.',
      },
      {
        id: 'violao-trocas-roteiro', tipo: 'roteiro', habilidade: 'violao.trocas',
        pergunta: 'Com o violão no colo, treine a troca.',
        passos: [
          'Montei C e Am e todas as cordas soaram, uma por uma.',
          'Troquei de um para o outro sem tirar os dedos 1 e 2 do lugar.',
          'Troquei a cada quatro batidas do metrônomo sem parar a outra mão.',
        ],
        atalhos: [{ rotulo: 'Abrir o metrônomo em 60', destino: '#pratica/metronomo-60' }],
        explicacao: 'Se a terceira parte travar, diminua o andamento ou troque a cada oito batidas.',
      },
    ],
    continuar: [{ rotulo: 'Tocar com uma base', destino: '#pratica/improviso' }],
  },
  {
    id: 'violao-dedilhado', titulo: 'Um dedo para cada corda', habilidade: 'violao.dedilhado',
    paginas: [
      {
        titulo: 'Polegar, indicador, médio e anelar',
        texto: 'Nas partituras, eles aparecem como p, i, m e a. O polegar cuida das três cordas graves. O indicador fica na terceira, o médio na segunda e o anelar na primeira.',
        formas: desenho('Am'),
        exemplos: [ouvirNotas('Ouvir p, i, m, a em Am', [45, 57, 60, 64])],
      },
      {
        titulo: 'Som igual',
        texto: 'Puxe a corda em direção à palma, com um movimento pequeno, e deixe a mão parada. Compare o volume do polegar com o dos outros dedos e equilibre.',
      },
    ],
    praticas: [
      {
        id: 'violao-dedilhado-subir', tipo: 'notas', habilidade: 'violao.dedilhado', instrumento: 'violao', diagrama: formaPelaCifra('Am'),
        resposta: [45, 57, 60, 64],
        pergunta: 'Monte o Am e toque p, i, m, a: quinta, terceira, segunda e primeira cordas.',
        explicacao: 'Lá, lá, dó, mi. A quarta corda fica em silêncio.',
      },
      {
        id: 'violao-dedilhado-voltar', tipo: 'notas', habilidade: 'violao.dedilhado', instrumento: 'violao', diagrama: formaPelaCifra('Am'),
        resposta: [45, 57, 60, 64, 60, 57],
        pergunta: 'Agora suba e volte: p, i, m, a, m, i.',
        explicacao: 'Seis notas que se repetem sem emenda. Esse desenho combina com compassos de três e de seis.',
      },
    ],
    continuar: [{ rotulo: 'Abrir o metrônomo em 6/8', destino: '#pratica/metronomo-50-6x8' }],
  },
  {
    id: 'violao-pestana', titulo: 'Uma forma, muitos acordes', habilidade: 'violao.formas-moveis',
    paginas: [
      {
        titulo: 'O dedo vira pestana',
        texto: 'Deite o indicador sobre as cordas e monte a forma de E à frente dele. Com a pestana na casa 1, o acorde é F. Na casa 3, é G. A forma de A faz o mesmo com a fundamental na quinta corda.',
        formas: desenho('F', 'Bm'),
        exemplos: [ouvirAcordes('Ouvir F', 'F')],
      },
      {
        titulo: 'Pouco tempo de cada vez',
        texto: 'Gire o indicador um pouco para o lado do osso e traga o cotovelo para perto do corpo. Aperte por alguns segundos e solte. Se a mão cansar, volte aos acordes abertos.',
      },
    ],
    praticas: [
      {
        id: 'violao-pestana-sol', tipo: 'escolha', habilidade: 'violao.formas-moveis',
        pergunta: 'A forma de E com a pestana na casa 3 vira qual acorde?', opcoes: ['F', 'G', 'A'], resposta: 'G',
        explicacao: 'Na sexta corda, a casa 3 é sol. A fundamental da forma de E está nessa corda.',
      },
      {
        id: 'violao-pestana-desenho', tipo: 'escolha', habilidade: 'violao.formas-moveis', diagrama: formaPelaCifra('Bm'),
        pergunta: 'Que acorde está desenhado?', opcoes: ['Bm', 'Cm', 'Am'], resposta: 'Bm',
        respostaSonora: ouvirAcordes('Ouvir Bm', 'Bm'),
        explicacao: 'É a forma de Am com pestana na casa 2. Na quinta corda, a casa 2 é si.',
      },
      {
        id: 'violao-pestana-limpa', tipo: 'notas', habilidade: 'violao.formas-moveis', instrumento: 'violao', diagrama: formaPelaCifra('F'),
        resposta: notasDaForma(formaPelaCifra('F').casas),
        pergunta: 'Monte o F com pestana e toque corda por corda, da sexta para a primeira.',
        explicacao: 'Fá, dó, fá, lá, dó, fá. As cordas que mais falham são a segunda e a primeira. Ajuste o indicador nelas.',
      },
    ],
    continuar: [{ rotulo: 'Ver formas em outras casas', destino: '#pratica/acordes' }],
  },
  {
    id: 'violao-primeira-ideia', titulo: 'Sua primeira ideia no violão', habilidade: 'criacao.violao',
    paginas: [
      {
        titulo: 'Dois acordes bastam',
        texto: 'Escolha dois acordes que você troca com folga, como Em e C. Repita os dois com uma batida simples até a mão andar sozinha. A repetição abre espaço para você ouvir uma melodia.',
        formas: desenho('Em', 'C'),
        exemplos: [ouvirAcordes('Ouvir Em e depois C', 'Em', 'C')],
      },
      {
        titulo: 'A melodia pode vir da voz',
        texto: 'Cantarole sem letra por cima. Depois procure as notas nas duas cordas mais finas. Guarde o que você cantou, mesmo que pareça simples.',
      },
    ],
    praticas: [
      {
        id: 'ideia-violao-criar', tipo: 'roteiro', habilidade: 'criacao.violao',
        pergunta: 'Crie um começo de música.',
        passos: [
          'Repeti dois acordes até a batida ficar firme.',
          'Cantarolei uma melodia por cima e consegui repeti-la.',
          'Achei no violão pelo menos a primeira nota dessa melodia.',
        ],
        atalhos: [{ rotulo: 'Ligar uma base', destino: '#pratica/improviso' }, { rotulo: 'Guardar a ideia', destino: '#repertorio/nova' }],
        explicacao: 'Se a melodia fugir, grave a voz no celular e volte a ela depois.',
      },
    ],
  },
]
