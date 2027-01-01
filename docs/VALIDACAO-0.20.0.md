# Roteiro de validação — Sirene 0.20.0

Marque cada item no aparelho de verdade. Se algo falhar, anote o aparelho, a tela, o que você fez e o que aconteceu.

## Quando cada aparelho pode ser testado

| Aparelho | Antes do merge | Depois do merge |
| --- | --- | --- |
| Galaxy Tab S6 Lite | Sim, com o APK de teste | Atualização do app em uso |
| Casio, violão e microfone | Sim, ligados ao tablet ou perto dele | No app em uso |
| iPhone 15 | Não. Microfone e instalação exigem o endereço publicado | Sim, pelo Pages |

O APK de teste é o `app-debug.apk` do artefato `apk-de-teste`, na [execução 53197469618 do GitHub](https://github.com/Joao-Victor-Alves-Carvalho/Sirene/actions/runs/53197469618), disponível até 1º de abril de 2027. Ele se instala ao lado do Sirene e **começa vazio**. Serve para testar recursos, mas não prova a preservação dos seus dados. Outro APK de teste pode pedir a remoção deste antes, então não guarde nele nada que queira manter.

## Antes de atualizar: proteja seus materiais

Faça isto **antes do merge**, em cada aparelho. O PWA se atualiza sozinho ao abrir depois da publicação.

| Material | No backup JSON? | Como preservar |
| --- | --- | --- |
| Progresso, revisões e extensão vocal | Sim | Ajustes → Exportar backup |
| Ajustes | Sim | O mesmo arquivo |
| Fichas do Repertório, partes, dificuldades e anotações | Sim | O mesmo arquivo |
| Áudios do Acervo, com títulos e capas | **Não** | Guarde os arquivos originais fora do Sirene. O app não exporta áudio |
| Partituras MIDI, MusicXML e MXL | **Não** | Guarde os arquivos originais e anote as pistas escolhidas para cada mão. O app não exporta partitura |
| Letras e cifras do Caderno | **Não** | Abra a folha, toque em Editar, copie o texto inteiro para um arquivo `.txt` e anote o tom escolhido |

- [ ] Exportei o backup e confirmei que o arquivo existe fora do Sirene, no Drive, no iCloud ou em outro aparelho.
- [ ] Tenho o arquivo original de cada áudio. Os que só existem no Sirene estão anotados aqui: ____
- [ ] Tenho o arquivo original de cada partitura.
- [ ] Copiei cada folha do Caderno.
- [ ] Anotei quantas faixas, partituras e folhas existem: ____ / ____ / ____

**Não desinstale o app, não remova o ícone do iPhone e não limpe os dados do navegador.** Isso pode apagar tudo o que está fora do backup. Atualizar por cima mantém os dados no aparelho, e as cópias são a proteção caso algo dê errado. PWA, app Android e navegador do iPhone guardam dados separados.

Ao recuperar num aparelho vazio, importe o backup e depois os materiais. Uma partitura igual, com a mesma escolha de pistas, volta a se ligar à ficha. Áudios e folhas recebem um registro novo, então é preciso ligá-los de novo na ficha.

## Galaxy Tab S6 Lite

- [ ] O app abre deitado e em pé, sem nada cortado.
- [ ] No modo avião, Início, Estudo, Prática, Repertório, Caderno e Voz abrem.
- [ ] Em Tocar, a prática ocupa a tela inteira e o gesto de voltar sai dela.
- [ ] O metrônomo soa regular por dois minutos e para ao sair da tela.
- [ ] Um áudio do Acervo continua com a tela apagada, e os controles da tela bloqueada funcionam.
- [ ] Exportar backup abre o seletor do Android, e o arquivo aparece na pasta escolhida.

## Teclado Casio

Ligue o teclado ao tablet pelo cabo USB. Se o tablet carregar o teclado em vez de reconhecê-lo, confira o adaptador OTG.

- [ ] Ajustes → Teclado mostra “Detectado” e as notas pressionadas.
- [ ] Três notas juntas aparecem juntas, e nenhuma fica presa ao soltar.
- [ ] Em Tocar, o modo em espera avança com a nota certa. Um acorde exige todas as notas.
- [ ] Em Prática → Ritmo, as teclas marcam as batidas. Toques no pulso não aparecem como atrasados.
- [ ] Em Prática → Duas mãos, as duas mãos são reconhecidas.
- [ ] Ao desligar e religar o cabo, o teclado volta a ser detectado.

O iPhone não oferece conexão MIDI no navegador. Nele, use as teclas da tela ou o microfone.

## Violão

- [ ] Em Prática → Afinar violão, cada corda solta é identificada. Compare o resultado com outro afinador.
- [ ] Ao afrouxar e apertar uma corda, a orientação indica o sentido certo.
- [ ] Na lição As seis cordas, Tocar no meu violão reconhece notas soltas, uma por vez.
- [ ] Os diagramas e as batidas correspondem ao que a sua mão faz.

O microfone não avalia acordes nem batidas do violão. Nessas práticas, a avaliação é sua.

## Microfone

- [ ] Ao negar a permissão, o app explica o que houve e oferece outra forma de praticar.
- [ ] Ao permitir, o afinador de Voz acompanha a sua nota.
- [ ] Em Cantar, uma frase cantada sem forçar avança em espera. Teste com e sem ruído na sala.
- [ ] O Eco toca a frase, espera a sua voz e não confunde o próprio som com ela.
- [ ] Ao sair da tela, o indicador de microfone do aparelho apaga.

Aqueça antes, cante sem forçar e pare em caso de dor ou rouquidão.

## Materiais pessoais

Comece no APK de teste, com **cópias** dos arquivos.

- [ ] Importe um áudio no Acervo, um MIDI e um MusicXML no Tocar e um texto ou ChordPro no Caderno.
- [ ] Crie uma ficha em Repertório, ligue os materiais, adicione uma parte e anote dois andamentos.
- [ ] Feche e reabra o app. Tudo continua lá, e os links abrem o material certo.
- [ ] Exporte e importe o backup no mesmo app. Nada se duplica.

Depois da atualização do app em uso:

- [ ] Ajustes mostra a versão 0.20.0 no Android. No iPhone, a nova identidade e a tela Prática aparecem.
- [ ] A quantidade de faixas, partituras e folhas é a mesma que você anotou.
- [ ] Uma faixa toca, uma partitura abre e uma folha mantém o texto e o tom.
- [ ] As habilidades, as revisões e a extensão vocal continuam como antes.

## iPhone 15

Só depois da publicação no Pages. Abra pelo ícone já instalado.

- [ ] O app atualiza e mantém os dados. Se necessário, feche e abra outra vez.
- [ ] Nada fica sob a Dynamic Island nem sob a barra inferior, em pé e deitado.
- [ ] No modo avião, o app abre de novo pelo ícone.
- [ ] O metrônomo e as notas soam. Teste com o modo silencioso ligado e desligado e anote a diferença.
- [ ] Ao bloquear e desbloquear a tela, o som e o microfone podem ser iniciados de novo.
- [ ] O microfone funciona no afinador de violão e em Cantar.
- [ ] Um áudio, uma partitura e um texto podem ser escolhidos no app Arquivos.
- [ ] Exportar backup salva o arquivo em um lugar que você consegue abrir.

O ícone antigo pode continuar na tela inicial. Não reinstale só para trocá-lo sem antes proteger os materiais.

## Decisão

- [ ] Os materiais estão protegidos em todos os aparelhos.
- [ ] Tablet, Casio, violão e microfone foram aprovados no APK de teste.
- [ ] Decidi sobre os arquivos de marca no repositório público.
- [ ] Aceito que o iPhone só será validado depois da publicação.

O merge na `main` publica o Pages. Se os secrets de assinatura estiverem cadastrados, ele também lança o APK.
