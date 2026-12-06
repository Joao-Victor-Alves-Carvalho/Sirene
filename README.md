# Sirène

*The Art of Music*

Seu espaço pessoal de prática musical. Uma PWA para celular, em português do Brasil, com dados no aparelho e funcionamento offline após a primeira abertura com internet.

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

Veja a [visão](docs/VISAO.md), o [plano](docs/PLANO.md) e o [guia de colaboração](AGENTS.md).
