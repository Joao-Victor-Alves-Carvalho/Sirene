# HANDOFF — Sirene 0.20.0

## Estado

- Branch: `claude/modest-mendel-lwtosn`, a partir da `main` em `dc02f0d`.
- PR aberto para a `main`. Sem merge, publicação no Pages ou lançamento de APK. O João decide os próximos passos.
- Documentos: [relatório técnico](docs/RELATORIO-RENAISSANCE.md), [pedagogia](docs/PEDAGOGIA.md), [referências do Serenity](docs/REFERENCIAS-SERENITY.md), [roteiro de validação](docs/VALIDACAO-0.20.0.md) e [capturas](docs/capturas/).

## O que entrou

1. Identidade oficial do Renaissance, fixada no commit `9678910`.
2. Percursos independentes de teclado (7 lições), violão (8) e teoria (14, com as 8 de Fundamentos intactas).
3. Prática livre: metrônomo, ritmo, duas mãos, ouvido, leitura, acordes, afinador de violão e improviso.
4. Repertório pessoal: fichas, partes, dificuldades, andamento, evolução e materiais do aparelho.
5. Caderno importa texto e ChordPro.
6. Campo para anotar o projeto do Serenity, sem integração.

Os três recursos novos têm interruptor em Ajustes: `estudo-percursos`, `pratica-livre` e `repertorio-pessoal`.

## Para experimentar

```sh
npm ci
npm run build
npm run preview
```

Abra `/sirene/`. Para o APK de teste, que convive com o app instalado, use `npm run build:android` e `cd android && ./gradlew :app:assembleDebug`.

## Antes de publicar

- [ ] Decidir sobre os arquivos de marca em repositório público (relatório, decisão 1).
- [ ] Proteger os materiais de cada aparelho. Áudios, partituras e Caderno **não entram no backup**. Siga o [roteiro](docs/VALIDACAO-0.20.0.md).
- [ ] Validar tablet, Casio, violão e microfone com o APK de teste. O iPhone só pode ser validado depois da publicação.
- [ ] Cadastrar `SIRENE_KEYSTORE_BASE64` e `SIRENE_KEYSTORE_SENHA` nos secrets, se o APK for lançado, e guardar uma cópia da chave fora do GitHub.
- [ ] Decidir sobre o merge. **O merge na `main` publica o Pages. Com os secrets cadastrados, ele também lança o APK.**

## Para quem continuar

- `public/renaissance/` só muda pelo script do Renaissance Design System. Um teste confere os hashes.
- Não renomeie identificadores de lições, práticas ou habilidades. O histórico depende deles.
- Não mude `sirene.progress`, os nomes dos bancos, o `appId` nem a origem do Android.
- Um campo novo em uma tentativa precisa entrar em `normalizarTentativa`. Um campo novo em uma ficha precisa entrar em `normalizarPeca`. Fora deles, o campo é descartado na leitura.
- Todo laço de áudio passa por `iniciarLaco` e precisa parar ao sair da tela.

## Ideias para depois

- Incluir o Caderno e as partituras no backup.
- Importar a partitura e a referência do Serenity por arquivo.
- Abrir uma faixa específica do Acervo a partir da ficha.
