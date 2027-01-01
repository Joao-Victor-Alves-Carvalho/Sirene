# Relatório técnico — Sirene 0.20.0 no Renaissance

Entrega na branch `claude/modest-mendel-lwtosn`, a partir da 0.19.0 (`dc02f0d`). Nada foi mesclado, publicado no Pages ou lançado como APK.

## Identidade

- Origem: `renaissance-design` no commit `9678910980824b1224ed5889b590817146a35118`, copiada pelo script oficial para `public/renaissance/`.
- Um teste confere o hash de cada arquivo copiado, o desenho do símbolo embutido e o manifesto.
- O nome oficial é Sirene, sem acento. A frase é “O ouvido e a mão”. O app, o manifesto, o Android e a documentação foram atualizados.
- Cores, tipografia e raios vêm dos tokens. O palco escuro do Tocar e de Voz foi mantido, para as cores das mãos terem sempre o mesmo contraste.
- Saíram a lira, a fonte Cormorant e os ícones antigos.

## Dados

| Dado | Situação |
| --- | --- |
| Chave `sirene.progress` | Mesma chave. O documento passa da versão 3 para a 4 ao salvar |
| Tentativas, domínio e revisões | Preservados sem alteração |
| Extensão vocal, ajustes, interruptores e campos desconhecidos | Preservados |
| Bancos `sirene.acervo`, `sirene.caderno`, `sirene.repertorio` | Mesmos nomes e versões |
| Novo `repertorio` no progresso | Fichas, anotações e registro do que foi apagado. Entra no backup |
| Novo `ajustes.percurso` | Último percurso aberto em Estudo |

## Plataformas

- PWA: mesmo escopo, `start_url`, identificador e cache. Não há chamada de rede nova nem dependência nova.
- Android: mesmo pacote `app.sirene.musica`, mesma origem, mesmas permissões e mesma assinatura. O workflow mudou só no título da versão, de Sirène para Sirene.
- Teste no emulador: na primeira execução, dois dos sete testes falharam porque o launcher do emulador travou e o aviso dele cobriu o app. O script passou a ocultar avisos de travamento, e nenhum teste foi alterado por isso.
- Nenhuma chave ou segredo foi alterado.

## O que foi testado

| Área | Como | Resultado |
| --- | --- | --- |
| Qualidade | ESLint, TypeScript e 157 testes | Passou |
| Migração | Build da 0.19.0 no navegador com folha, áudio e 40 tentativas, trocado pelo build novo na mesma origem | O service worker atualizou e todos os dados continuaram |
| Offline | Servidor desligado e dez telas recarregadas | Todas abriram com fontes e imagens |
| Lições | As 29 percorridas até o fim pela interface, a 390 px | Passou, sem erro e sem estouro lateral |
| Áudio | Horário de cada som agendado no metrônomo a 120 bpm, subdivisão e parada ao sair | Intervalos exatos no relógio do áudio |
| Ritmo e duas mãos | Toques simulados no tempo certo, na tela e nas teclas F e J | Reconhecidos como certos |
| Afinador | Seis cordas sintetizadas, algumas desafinadas | Corda e direção corretas |
| Permissões | Microfone permitido, negado e desligado ao sair | Há alternativa quando é negado, e a captura termina |
| Voz | Scripts da 0.19.0 para Cantar e Eco | Passou |
| Repertório | Criar, anotar, ligar material, exportar, apagar e importar | O apagado não volta, e um aparelho novo recebe tudo |
| Interruptores | Percursos, prática livre e repertório desligados | Estudo e barra voltam ao formato anterior |
| Telas | iPhone 13 emulado, 360 px, 800 × 1333 e 1333 × 800, claro e escuro | Sem estouro lateral e sem erro no console |
| Android | Compilação local do APK de teste | Passou |
| Android no emulador | Workflow do GitHub com a tela do Tab S6 Lite | Os 7 testes passaram na [execução 53196751269](https://github.com/Joao-Victor-Alves-Carvalho/Sirene/actions/runs/53196751269) |

A emulação do iPhone usa o Chromium com o tamanho e o toque do aparelho. Ela não reproduz o Safari.

## O que falta conferir em aparelho

- Safari no iPhone: metrônomo com o botão de silêncio ligado, microfone e app instalado.
- Microfone do tablet e do celular com violão de verdade.
- Casio CT-S200 nas práticas de duas mãos e de ritmo.
- Atraso de fones Bluetooth nas práticas de ritmo.
- APK assinado. Ele nunca foi gerado pelo GitHub, porque os segredos ainda não estão cadastrados.

## Decisões para o João rever

1. **Arquivos de marca em repositório público.** O `renaissance-design` é privado, com todos os direitos reservados, e o Sirene é público. Ao adotar a identidade, símbolo, tokens e CSS ficam visíveis na branch. Se isso não for desejado, torne o repositório do Sirene privado. O plano gratuito do GitHub não publica Pages a partir de repositório privado.
2. **Barra de navegação.** Prática e Repertório entraram na barra. No celular, Voz fica dentro de Prática e Acervo, dentro de Repertório. Os endereços antigos continuam funcionando.
3. **Ícone no iPhone.** O iOS guarda o ícone da instalação. O novo só aparece ao remover e instalar de novo. Exporte o backup antes e lembre que Acervo, partituras e Caderno não entram nele.

## Limites conhecidos

- O microfone ouve uma nota por vez. Acordes no violão dependem de autoavaliação.
- O Caderno fica fora do backup, como antes. Uma ficha ligada a uma folha mostra que ela não está no aparelho novo.
- ChordPro é lido para texto com acordes acima da letra. Diagramas e tablaturas do formato são ignorados.
- Com a tela do celular bloqueada, o sistema pode parar o metrônomo.

Capturas em [capturas](capturas/). Progressão em [PEDAGOGIA.md](PEDAGOGIA.md).
