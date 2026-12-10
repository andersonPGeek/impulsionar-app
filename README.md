# ImpulsionAR Carreira

App mobile (Android e iOS) de gestão de carreira gamificada da ImpulsionAR, feito com **Expo SDK 58 + React Native + TypeScript** e **Supabase** como backend.

## Rodar no celular

```bash
npm install
cp .env.example .env.local   # preencha com a URL e a chave anon do Supabase
npx expo start
```

Escaneie o QR Code com o app **Expo Go** (Android/iOS). Sem o `.env.local` o app abre em **modo demonstração** (progresso local, nada é salvo).

## Conectar o Supabase

1. No painel do Supabase: **Project Settings → API**. Copie a **Project URL** e a chave **anon / publishable**.
2. Cole em `.env.local`:
   ```
   EXPO_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
   EXPO_PUBLIC_SUPABASE_ANON_KEY=...
   ```
   ⚠️ Nunca use a `service_role` no app: tudo que começa com `EXPO_PUBLIC_` vai dentro do aplicativo.
3. Crie as tabelas rodando, **nesta ordem**, os arquivos de `supabase/migrations/` no **SQL Editor** do Supabase (ou `npx supabase db push` com a CLI vinculada ao projeto):
   1. `20261210230214_fundacao_gamificacao.sql`
   2. `20261210230252_home_jornada.sql`
   3. `20261210230305_revoke_handle_new_user.sql`
4. Em **Authentication → Providers → Email**, deixe o login por e-mail ativo. Para testar rápido, dá para desligar "Confirm email".

## Estrutura

```
src/
  app/                 rotas (Expo Router)
    (auth)/            boas-vindas e login/cadastro
    (tabs)/            Início, Carreira, Vagas, Formação, Mentor IA
    onboarding.tsx     onboarding essencial (F01)
    objetivo.tsx       objetivo de carreira
    diario/            novo registro e histórico do diário (F05)
    carteira.tsx       carteira de conquistas
  components/          botões de jogo, barra de XP, partículas, confete, medalha...
  game/                níveis, catálogo de conquistas, tipos de diário
  lib/                 cliente Supabase, sessão, backend (Supabase ou demo) e estado do jogo
  theme/               cores, fontes e espaçamentos da marca
supabase/migrations/   banco: perfis, regras de XP, conquistas, RLS
```

## Identidade visual

Extraída de impulsionartalentos.com.br:

| Token | Cor |
|---|---|
| Deep Ocean (primária) | `#0D3B68` |
| Growth (destaque) | `#2ECC70` |
| Soft (fundo) | `#F6F6F9` |
| Muted (texto secundário) | `#65758B` |
| Gradiente da marca | `#0D3B68 → #2ECC70` |

Títulos em **Montserrat**, textos em **Inter**. O símbolo da marca está em `assets/logo-symbol.png` (gerado a partir do logo do site; trocar pelo arquivo original em alta resolução quando disponível).

## Regras de gamificação já no banco

- XP e conquistas são concedidos **só pelo servidor** (`award_xp` e `unlock_achievement` não podem ser chamadas pelo app).
- Idempotência: a mesma regra + mesma evidência nunca gera XP duas vezes; conquista não repetível só desbloqueia uma vez.
- RLS: cada pessoa só lê os próprios dados; o app só pode alterar o nome de exibição.
- Animações respeitam "reduzir movimento" do sistema.

## Comandos

```bash
npm run typecheck   # TypeScript
npm run lint        # ESLint
```
