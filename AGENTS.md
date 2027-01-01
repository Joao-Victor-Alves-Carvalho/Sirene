# Sirene — guia para Codex e Claude

## O projeto

Sirene é o espaço pessoal de aprendizado musical do João, em português do Brasil, para celular e tablet. É um PWA offline com React 19, Vite e TypeScript estrito, também empacotado como app Android com Capacitor, sem login, backend ou IA. Aprender jogando pode incluir sons e movimento, com liberdade para experimentar. O progresso é um mapa de habilidades dominadas. Não há metas cobrando, pontos, ranking, sequência de dias ou punição por errar. Acessibilidade vem antes da estética. Visão e plano em [docs/VISAO.md](docs/VISAO.md) e [docs/PLANO.md](docs/PLANO.md).

## Mapa do código

Atualize esta seção em cada PR.

| Caminho | Responsabilidade |
| --- | --- |
| `src/main.tsx`, `src/App.tsx` | Entrada, navegação com atalhos de prática, estado e tema |
| `src/screens/Inicio.tsx`, `src/lib/sessaoInicio.ts`, `src/lib/mapaHabilidades.ts` | Boas-vindas, sessão sugerida e relato qualitativo de habilidades |
| `src/screens/`, `src/estilos.css` | Telas, layout, temas, foco e movimento reduzido |
| `src/lib/usarAtualizacao.ts` | Instalação automática de versões sem interromper a sessão em uso |
| `src/lib/progresso.ts`, `src/lib/aparelho.ts` | Salvamento, backup mesclável e UUID da instalação |
| `src/lib/aprendizado.ts` | Tentativas imutáveis, domínio calculado e revisões via Leitner |
| `src/lib/entradaNotas.ts`, `src/lib/midi.ts`, `src/lib/usarEntradaNotas.ts` | Entrada comum de notas, interpretação MIDI e conexão USB |
| `src/screens/Teclado.tsx`, `src/screens/TecladoNotas.tsx` | Teclado acessível e teste de conexão em Ajustes |
| `src/lib/sintese.ts`, `src/lib/timbrePiano.ts` | Síntese local de piano, agendamento de notas e clique do metrônomo |
| `src/content/` | Lições, modelo de práticas e repertório de domínio público do modo Tocar |
| `src/content/percursos.ts`, `src/content/licoes-*.ts` | Percursos independentes de teclado, violão e teoria. Fundamentos mantém os identificadores originais |
| `src/lib/acordes.ts`, `src/lib/violao.ts` | Acordes, cifras, posições no braço e leitura das cordas soltas |
| `src/screens/MostrarPratica.tsx`, `src/screens/BracoViolao.tsx`, `src/screens/DiagramaAcorde.tsx`, `src/screens/GradeRitmo.tsx` | Prática comum às lições e à Prática livre, braço tocável, diagramas e grade de ritmo |
| `src/screens/PraticaCoordenacao.tsx`, `src/screens/PraticaRoteiro.tsx`, `src/lib/usarEnsaio.ts` | Duas mãos, atividades fora da tela e contagem de entrada |
| `src/screens/Pratica.tsx`, `src/screens/pratica/`, `src/lib/ferramentasPratica.ts` | Prática livre e endereços das ferramentas, como `#pratica/metronomo-50-6x8` |
| `src/lib/perguntasLivres.ts`, `src/lib/gerarRitmo.ts`, `src/lib/improviso.ts` | Perguntas, ritmos e bases gerados com semente |
| `src/lib/metronomo.ts`, `src/lib/usarMetronomo.ts` | Compassos, acentos, silêncio, aceleração e laço de áudio |
| `src/screens/Repertorio.tsx`, `src/screens/repertorio/`, `src/lib/repertorioPessoal.ts` | Fichas, partes, anotações e evolução, dentro do progresso e do backup |
| `src/lib/referenciaExterna.ts`, `docs/REFERENCIAS-SERENITY.md` | Formato para praticar projetos do Serenity no futuro, sem integração |
| `src/content/progressoesTocar.ts` | Progressões de acordes geradas em três tons, com inversões próximas |
| `src/screens/Caderno.tsx`, `src/lib/caderno.ts`, `src/lib/cifras.ts`, `src/lib/importarFolha.ts` | Letras e cifras do João, leitura de texto e ChordPro, transposição e rolagem |
| `src/lib/nativo.ts`, `src/lib/sessaoMidia.ts` | Ponte com os plugins Android e controles de mídia do sistema |
| `src/lib/usarArquivosRecebidos.ts`, `src/lib/usarTelaAcesa.ts`, `src/lib/usarTablet.ts` | Arquivos compartilhados com o app, tela acesa na prática e layout de tablet |
| `src/screens/SobreAndroid.tsx`, `src/lib/versaoNova.ts` | Versão instalada e busca de APK novo em Ajustes |
| `android/app/src/main/java/` | Plugins de MIDI, reprodução em segundo plano, arquivos e tela |
| `android/app/src/androidTest/`, `android/testar-no-emulador.sh` | Teste do APK num emulador com a tela do Galaxy Tab S6 Lite |
| `capacitor.config.json` | Identidade do app Android. Mudar `appId` ou a origem apaga os dados do João |
| `src/lib/variarEscolha.ts` | Sorteio com semente para as práticas de reconhecimento e suas correções sonoras |
| `src/screens/Tocar.tsx`, `src/screens/VisualizadorTocar.tsx`, `src/lib/tocar.ts` | Sessão comum à Pauta e à Cascata, tempo, acordes e geometria do teclado |
| `src/screens/ImportarPartitura.tsx`, `src/lib/leituraPartitura.worker.ts`, `src/lib/repertorioLocal.ts` | Seletor de partituras, leitura offline e armazenamento no aparelho |
| `src/lib/importarMidi.ts`, `src/lib/importarMusicXml.ts`, `src/lib/partituraImportada.ts` | Leitura de MIDI e MusicXML e montagem dos trechos em comum |
| `src/lib/pitch.ts`, `src/lib/usarMicrofonePitch.ts`, `src/lib/usarMicrofoneNotas.ts` | Detecção monofônica, captura local e entrada de notas por microfone |
| `src/screens/Voz.tsx`, `src/screens/PraticasVoz.tsx`, `src/lib/exerciciosVoz.ts` | Afinador, exercícios vocais, extensão confortável e geração de referências |
| `src/screens/Cantar.tsx`, `src/screens/Eco.tsx`, `src/screens/VisualizadorVoz.tsx` | Cantar melodias em espera, com tempo ou de memória, frases de ouvido e linha da voz |
| `src/lib/cantar.ts`, `src/lib/usarSessaoDeCanto.ts` | Melodia, transposição para a voz, avaliação do canto e sessão de microfone com referências |
| `src/content/trilhaVoz.ts`, `src/screens/TrilhaVoz.tsx` | Guias de respiração, postura, aquecimento, afinação e saúde vocal |
| `src/screens/Estudo.tsx`, `src/screens/Pauta.tsx`, `src/content/revisao.ts` | Percursos de Estudo, pauta SVG nas claves de sol e fá, domínio por lição e revisões |
| `src/screens/PraticaAcorde.tsx`, `src/screens/EscutaGuiada.tsx` | Prática de tríades e escuta com o Acervo |
| `src/screens/PraticaRitmo.tsx`, `src/lib/praticaRitmo.ts` | Contagem de entrada, toques MIDI ou tela e avaliação de ritmo |
| `src/screens/Acervo.tsx`, `src/screens/ReprodutorAcervo.tsx` | Biblioteca, player, fila visível e minirreprodutor |
| `src/lib/useReproducao.ts`, `src/lib/filaReproducao.ts`, `src/lib/controlesMidia.ts` | Reprodução, modos da fila e controles nativos estáveis |
| `src/lib/metadadosAudio.ts`, `public/imagens/` | Metadados locais e capa padrão do Sirene |
| `src/screens/FerramentasAcervo.tsx`, `src/lib/loop.ts` | Loop A–B e velocidades de estudo |
| `src/lib/biblioteca.ts`, `src/lib/audio.ts`, `src/lib/formatosAudio.ts` | IndexedDB, fila de importação, formatos, metadados e duração |
| `src/sw.ts` | Cache offline e recebimento local pelo menu Compartilhar |
| `src/lib/beta.ts` | Catálogo e padrões dos recursos em teste |
| `src/lib/standards.test.ts` | Contratos de versão, ícones e betas |
| `public/renaissance/` | Identidade oficial copiada pelo script do Renaissance Design System. Nunca edite à mão |
| `vite.config.ts`, `src/screens/Simbolo.tsx` | Manifesto, cache offline e símbolo embutido |
| `docs/VISAO.md`, `docs/PLANO.md`, `docs/PEDAGOGIA.md` | Visão fundadora, entregas aprovadas e progressão pedagógica |
| `.github/` | CI, Deploy automático e modelo de PR |

## Comandos

Use Node.js 22 LTS (22.13 ou superior) ou 24+.

```sh
npm ci
npm run check
npm test
npm run build
npm run dev
```

Para o app Android, com Java 21 e o Android SDK 36:

```sh
npm run build:android
cd android && ./gradlew :app:assembleDebug
```

O arquivo sai em `android/app/build/outputs/apk/debug/`. O workflow Android compila e testa o APK num emulador a cada PR.

`npm run check` roda lint e verificação de tipos. `npm run preview` serve o build de produção em `/sirene/` para testar o service worker.

## Fluxo de trabalho

1. Comece com `git fetch origin`. Liste PRs abertos e leia `git log --oneline -15 origin/main`. Se já houver trabalho sobre a mesma ideia, consulte o João antes de duplicá-lo.
2. Parta da `origin/main`. Uma ideia = uma branch (`codex/<assunto>` ou `claude/<assunto>`) = um PR.
3. Faça commits convencionais em pt-BR. Use staging por caminhos explícitos. Nunca use `git add .` ou `git add -A`.
4. Suba a versão em `package.json` e `package-lock.json`. Use minor para novidade e patch para correção.
5. Rode os comandos de verificação, confira mudanças visuais a 390 px, 800 × 1333 e 1333 × 800 e abra o PR com o modelo.
6. Antes do merge, atualize a branch com a `main` e aguarde o job `check` verde para o commit atual. O squash merge do próprio PR está autorizado.
7. Nunca faça push direto na `main` nem force-push na branch de outro agente. A proteção da `main` deve exigir PR, `check` e branch atualizada. Cada merge na `main` dispara o Deploy. Confira se a execução terminou verde e informe o link. O disparo manual permanece disponível no GitHub.

## Checklist de padrões

- [ ] O PR explica qual método a funcionalidade atende e o que conferir no celular.
- [ ] O app funciona offline, com foco visível, teclado, rótulos, contraste e layout a 390 px e no tablet.
- [ ] O recurso nasce ligado, com selo beta e interruptor em Ajustes.
- [ ] A mudança preserva dados antigos, direitos autorais e segredos.
- [ ] O mapa do código e a versão foram atualizados. Os comandos de validação passaram.

`src/lib/standards.test.ts` cresce com o app. Nunca afrouxe o teste só para passar.

## Filtro de metodologia

Toda funcionalidade deve apoiar repetição espaçada, prática de recuperação (reconhecer de ouvido, cantar ou tocar de memória), input compreensível (ouvir muito), produção com feedback e correção ou prática variada e intercalada. Gamificação só entra se fizer aprender. Errar nunca é punido. Se uma ideia do João não passar pelo filtro, proponha um ajuste em vez de implementá-la como está.

## Progresso e salvamentos

A chave fixa do localStorage é `sirene.progress`. A versão está dentro do documento e a chave nunca muda. `normalizeProgress` lê formatos antigos e preserva os dados. Salve automaticamente e ofereça exportação e importação de arquivo JSON com progresso e ajustes. Use `mergeProgress` ao importar, unindo tentativas por UUID. Cada registro é imutável e inclui o instante, o UUID do aparelho, a habilidade, a modalidade e a fonte. Calcule domínio e próximas revisões a partir do histórico. Informe na tela que áudios do Acervo, partituras locais e Caderno ficam fora do backup. Solicite `navigator.storage.persist()` e avise, se negado ou indisponível, que o iPhone pode apagar dados após um período sem uso.

## Recursos beta

Cadastre interruptores em `src/lib/beta.ts`. Todo recurso novo nasce ligado, mostra o selo beta na interface e pode ser desligado em Ajustes. Desligar um recurso preserva seus dados.

## Direito autoral

Nenhuma letra, cifra, partitura ou gravação protegida entra no repositório. Conteúdo de terceiros só entra se o João colar ou importar e fica no aparelho. Exercícios gerados pelo app, como notas, intervalos, acordes e ritmos, podem ficar no código.

## Segurança e segredos

Chaves só em secrets do GitHub. Nunca grave ou mostre chaves no código ou em logs. A chave de assinatura do APK fica com o João e nos secrets `SIRENE_KEYSTORE_BASE64` e `SIRENE_KEYSTORE_SENHA`. Ignore `node_modules/`, `dist/`, `dist-android/`, `*.jks`, `.env*` e logs.

## Qualidade

Mantenha a lógica em funções puras em `src/lib/`, com testes. Isole chamadas de armazenamento e APIs do navegador nessa pasta e mantenha as telas em `src/screens/`. Preserve foco visível, teclado, rótulos, contraste, movimento reduzido, funcionamento offline e layout a 390 px. Mantenha o teclado na tela disponível onde houver entrada de notas. Use Web MIDI sem SysEx e registre a fonte de cada tentativa. Explique dependências novas no PR.

## Específico de cada ferramenta

Codex e Claude implementam quando o João pedir, um de cada vez sobre a mesma ideia. Quando o João pedir uma revisão, rode os testes, confira a interface a 390 px e comente no PR, sem reescrever a branch.

## Saúde vocal

O módulo de voz não substitui professor. Oriente a aquecer, cantar sem forçar e parar em caso de dor ou rouquidão.
