# Plano do Sirène

A [visão fundadora](VISAO.md) descreve a direção de longo prazo. Este plano registra o que foi aprovado para a fase atual.

## Objetivo

Dar ao João um espaço offline para ouvir, cantar, praticar percepção e perceber o que já domina, no celular e no próprio ritmo.

## Métodos

- **Repetição espaçada.** Retomar habilidades no momento em que a revisão ajuda a lembrar.
- **Recuperação.** Reconhecer de ouvido, reproduzir ritmos e cantar ou tocar de memória.
- **Input compreensível.** Ouvir bastante, com repetição e velocidade ajustáveis para perceber detalhes.
- **Produção com feedback.** Ver ou ouvir um retorno e tentar novamente sem punição.
- **Prática variada e intercalada.** Misturar habilidades e formatos em sessões curtas.

## Módulos da v1

| Ordem | Módulo | Entrega | Métodos |
| --- | --- | --- | --- |
| A | Acervo | Importação individual ou em lote, armazenamento no aparelho, player e Media Session. Depois, loop A–B e velocidade de 0,5× a 1,25× com tom preservado. | Input compreensível. Repetir um trecho também prepara a recuperação de memória. |
| B | Voz | Afinador por microfone com nota, frequência e cents usando YIN ou MPM testado com senoides e ruído. Sustentar uma referência, registrar extremos confortáveis e usá-los nos exercícios. Aquecimento com sirene, vibração de lábios, escalas de cinco notas e orientações curtas. | Produção com feedback, recuperação e prática variada. |
| C | Estudo | Intervalos e depois acordes maiores e menores com áudio gerado. Leitura em clave de sol em SVG original, reprodução de ritmos por toque e espaço local para letras ou cifras coladas pelo João. | Recuperação, input compreensível, produção com feedback e prática intercalada. |
| D | Progresso | Tentativas por habilidade, domínio de 0 a 1 e revisão espaçada por Leitner, com testes. Mapa em “Minhas habilidades” no Início e sugestão de sessão curta com revisões pendentes misturadas. | Repetição espaçada e prática intercalada. |

## Roadmap

A estrutura inicial e o Acervo foram publicados em PRs próprios. A próxima fase segue esta ordem:

0. Publicação automática e atualizações do PWA.
1. Visão fundadora consolidada.
2. Motor de aprendizado, revisão espaçada, conteúdo tipado e sons gerados.
3. Entrada de notas na tela e via MIDI USB como etapa 2.5.
4. Etapa 3, trilha Fundamentos em grupos de duas ou três lições.
5. Etapa 4, Voz em PRs pequenos. Afinador, sustentação, extensão e trilha guiada.
6. Etapa 5, Início com sessão sugerida, boas-vindas e mapa de habilidades.

## Histórico de decisões

- **PWA em vez de app nativo nesta fase.** Um único build cobre iPhone e Android, pode ser instalado pela tela inicial e funciona offline depois do primeiro carregamento. O GitHub Pages publica os arquivos estáticos sem exigir backend.
- **Dados no aparelho.** IndexedDB guarda os áudios em arquivos binários. LocalStorage guarda o progresso e os ajustes em formato versionado, com exportação manual para JSON.

- **Player do Acervo com áudio HTML nativo.** O navegador decodifica e reproduz arquivos do aparelho. A Media Session integra o player aos controles do sistema, com suporte que depende do navegador. Web Audio fica reservado à geração de exercícios e à análise de microfone.
- **Ferramentas de escuta.** O loop A–B repete um trecho da faixa atual. A velocidade varia de 0,5× a 1,25× e usa a preservação de tom do navegador. A marcação fica na sessão e é limpa ao trocar de faixa.
- **Caminhos relativos no build do Pages.** A base configurada no Vite é `/sirene/`. O build usa URLs relativas para funcionar também quando o Pages usa a grafia `/Sirene/` do repositório.
- **Publicação a cada merge.** O Deploy publica a `main` no GitHub Pages. O service worker instala o build automaticamente. Durante reprodução ou alterações em curso, a interface usa a nova versão na próxima abertura.
- **Tentativas preparadas para mesclagem.** Cada tentativa guarda UUID, horário, instalação, habilidade, resultado, modalidade e fonte. A importação une por UUID, preserva dados legados e aplica os ajustes presentes no backup. Domínio e revisão são derivados do histórico. Uma tentativa com ajuda aproxima a revisão e mantém o domínio conquistado.
- **Síntese local.** Web Audio gera notas e pulsos a partir de descrições tipadas. A trilha usa esse modelo para exemplos e exercícios, com tempo de início disponível para comparar batidas.
- **Entrada comum de notas.** Tela e MIDI produzem os mesmos eventos de ataque e soltura, com fonte, intensidade e tempo. O teclado USB é opcional, depende da Web MIDI e só pede permissão após o comando em Ajustes. A conexão acompanha dispositivos adicionados ou removidos.
- **Primeiro grupo de Fundamentos.** Som e notas, pauta em clave de sol e pulso e ritmo. As práticas alimentam as revisões com fontes e modalidades separadas nos registros. A execução rítmica admite variação de até um quarto de pulso, limitada entre 110 e 200 ms.
- **Segundo grupo de Fundamentos.** Tons e semitons, intervalos e escala maior. Três intervalos iniciam o treino. Depois de duas recuperações espaçadas em cada um, a trilha amplia o repertório. A escala inclui exemplo mais lento para cantar junto e sequência tocável na tela ou via MIDI.
