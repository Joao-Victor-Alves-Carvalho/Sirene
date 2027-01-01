# Sirene

*O ouvido e a mão*

Seu espaço pessoal de prática musical. Uma PWA e um app Android, em português do Brasil, com dados no aparelho e funcionamento offline após a primeira abertura com internet.

## Rodar localmente

Com Node.js 22 LTS (22.13 ou superior) ou 24+:

```sh
npm ci
npm run dev
```

Abra a rota `/sirene/` no endereço mostrado pelo Vite. Para testar offline, rode `npm run build` e depois `npm run preview`. O service worker é gerado no build.

## Publicação

No GitHub, abra **Settings → Pages → Source → GitHub Actions**. Cada merge na `main` dispara o Deploy. Acompanhe o resultado em **Actions → Deploy**. Para uma execução manual, use **Run workflow** na `main`.

Em **Settings → Branches**, adicione proteção para `main`. Exija pull request, o status check `check` e branches atualizadas antes do merge. Aplique as regras também a administradores e mantenha force-push e exclusão desabilitados.

## App Android

O workflow **Android** compila o APK, testa num emulador com a tela do Galaxy Tab S6 Lite e, na `main`, publica o arquivo assinado em **Releases**. Para a publicação funcionar, cadastre em **Settings → Secrets and variables → Actions**:

- `SIRENE_KEYSTORE_BASE64`, o arquivo da chave em Base64;
- `SIRENE_KEYSTORE_SENHA`, a senha da chave.

Guarde uma cópia da chave fora do GitHub. Sem ela, uma versão nova só entra depois de desinstalar o app, o que apaga os dados.

Veja a [visão](docs/VISAO.md), o [plano](docs/PLANO.md), a [pedagogia](docs/PEDAGOGIA.md) e o [guia de colaboração](AGENTS.md).
