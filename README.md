# Cardápio de Projetos

Portfólio pessoal em formato de "cardápio de oportunidades": cada projeto real
já publicado vira um "prato" — nome, descrição, stack ("ingredientes") e link
ao vivo — organizado por categoria, terminando sempre num convite de contato.

Next.js (App Router) + Tailwind v4, sem dependências externas de UI.

## Rodando localmente

```bash
npm install
cp .env.example .env.local   # preencha os valores, veja abaixo
npm run dev
```

Abra [http://localhost:3000](http://localhost:3000).

**Sem tokens configurados, o site funciona normalmente** — ele cai para uma
lista de projetos de exemplo (`MOCK_PROJECTS` em `src/lib/projects.ts`), só
pra você ver o layout funcionando. Nada quebra por falta de API.

## Variáveis de ambiente

Veja `.env.example`. Resumo:

| Variável | Pra que serve | Onde gerar |
|---|---|---|
| `GITHUB_USERNAME` | usuário cujos repositórios públicos entram no cardápio | — |
| `GITHUB_API_TOKEN` | aumenta o rate limit da API do GitHub (opcional, mas recomendado) | [github.com/settings/tokens](https://github.com/settings/tokens) |
| `VERCEL_API_TOKEN` | lista os projetos/deploys da sua conta Vercel | [vercel.com/account/tokens](https://vercel.com/account/tokens) |
| `VERCEL_TEAM_ID` | só se os projetos estiverem num Team, não numa conta pessoal | URL do dashboard do time |

**Nunca cole tokens direto no código ou no chat com o assistente de IA** — eles
vão só no `.env.local` (que já está no `.gitignore` e nunca é commitado).

## Como funciona o cruzamento GitHub ↔ Vercel

1. `src/lib/github.ts` busca os repositórios públicos (sem forks, sem
   arquivados) do usuário configurado.
2. `src/lib/vercel.ts` busca os projetos da conta/time da Vercel e o deploy de
   produção mais recente de cada um.
3. `src/lib/projects.ts` cruza os dois **pelo nome** (normalizado, sem
   maiúsculas/hífens) e só monta um "prato" quando existem os dois lados: um
   repositório no GitHub **e** um deploy de produção ativo na Vercel. Repositório
   sem deploy correspondente simplesmente não aparece no cardápio.
4. A categoria de cada prato (Entradas, Pratos principais, Especialidade da
   casa, Sobremesa) é inferida por palavras-chave no nome/descrição/topics do
   repositório — ajuste as regras em `inferCategory()` se a classificação
   automática errar pra algum projeto seu.
5. Se as duas APIs falharem (ou os tokens não estiverem configurados), a
   função cai para os dados mock — a página nunca quebra por causa disso.
6. A página usa **ISR** (`export const revalidate = 86400` em
   `src/app/page.tsx`): os dados são revalidados a cada 24h em produção, então
   um projeto novo aparece sozinho, sem precisar editar código ou redeployar.

## Onde editar o que é placeholder

- `src/lib/site-config.ts` — nome, WhatsApp, e-mail, Instagram (tudo marcado com `TODO`).
- `src/components/ProcessSection.tsx` — os passos de "como funciona".
- `src/components/SocialProof.tsx` — depoimentos (ou remova a seção do `page.tsx` se ainda não tiver nenhum).

## Deploy

```bash
npx vercel
```

Ou importe o repositório em [vercel.com/new](https://vercel.com/new) e
configure as mesmas variáveis de ambiente do `.env.example` no dashboard do
projeto (Settings → Environment Variables).
