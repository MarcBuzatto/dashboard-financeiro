# Dashboard Financeiro & Controle de Clientes

Sistema web pessoal (single-user) para gestão financeira e controle de clientes,
focado no modelo de revenda de produtos do Mercado Livre. Implementa a
[especificação técnica](docs/especificacao_dashboard_financeiro.docx) completa.

## Stack

- **Next.js 14** (App Router, TypeScript, Server Actions)
- **Supabase** (PostgreSQL, Auth, RLS)
- **Tailwind CSS** (mobile-first)
- **SheetJS** (exportação `.xlsx` no browser)
- **Recharts** (gráficos)
- **Vitest** + Testing Library (testes)

## Funcionalidades

- **Dashboard**: métricas do mês, ranking de clientes por lucro, últimas vendas e pendências financeiras.
- **Clientes**: CRUD com busca em tempo real, preview de lucro, soft delete e perfil com resumo financeiro.
- **Vendas**: cadastro em passos, cálculo automático de custo/cobrado/lucro como _snapshot_ (preserva histórico), filtros e status com transição livre.
- **Relatórios**: visão mensal (resumo, por cliente, por status, detalhamento) e anual (gráfico + tabela).
- **Exportação Excel**: abas Resumo, Vendas, Por Cliente e Pendências, por cliente/período.

## Configuração local

### 1. Pré-requisitos

- Node.js 20+ (testado com Node 24)
- Uma conta no [Supabase](https://supabase.com)

### 2. Instalar dependências

```bash
npm install
```

### 3. Criar o projeto no Supabase e aplicar o schema

**Opção A — via Dashboard (mais simples):**

1. Crie um projeto em [supabase.com/dashboard](https://supabase.com/dashboard).
2. Em **SQL Editor**, cole e execute o conteúdo de
   [`supabase/migrations/20250610000000_init.sql`](supabase/migrations/20250610000000_init.sql).
3. Em **Authentication → Users**, crie seu usuário (e-mail + senha).

**Opção B — via Supabase CLI:**

```bash
npx supabase link --project-ref <SEU_PROJECT_REF>
npx supabase db push
```

### 4. Variáveis de ambiente

Copie `.env.example` para `.env.local` e preencha com os valores do seu projeto
(**Project Settings → API**):

```bash
NEXT_PUBLIC_SUPABASE_URL=https://SEU-REF.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=sua-anon-key
# Opcional, só para o seed:
SUPABASE_SERVICE_ROLE_KEY=sua-service-role-key
```

### 5. Rodar em desenvolvimento

```bash
npm run dev
```

Acesse [http://localhost:3000](http://localhost:3000) e faça login com o usuário criado no passo 3.

### 6. (Opcional) Dados de demonstração

```bash
# PowerShell
$env:SEED_USER_ID="<uuid-do-seu-usuario>"   # veja em Authentication → Users
node scripts/seed.mjs
```

## Scripts

| Comando | Descrição |
| --- | --- |
| `npm run dev` | Servidor de desenvolvimento |
| `npm run build` | Build de produção |
| `npm run start` | Servir o build |
| `npm run test` | Testes (Vitest) |
| `npm run test:coverage` | Testes com cobertura |
| `npm run typecheck` | Checagem de tipos |
| `npm run lint` | ESLint |
| `npm run format` | Prettier |

## Deploy (produção)

1. Suba o repositório no GitHub.
2. Importe no [Vercel](https://vercel.com) e configure as variáveis
   `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
3. Deploy automático a cada push. HTTPS e CDN inclusos.

## Segurança

Veja [SECURITY.md](SECURITY.md) para o relatório de auditoria e as decisões de
mitigação. Toda tabela usa **Row Level Security**; cada usuário só acessa os
próprios dados.

## Estrutura

```
src/
  app/
    (app)/            # Rotas autenticadas (dashboard, clientes, vendas, relatórios)
    login/            # Tela de login
    auth/signout/     # Encerramento de sessão
  components/         # UI reutilizável e layout
  lib/
    domain/           # Regras puras: cálculo, validação, status, formatação
    data/             # Acesso a dados (Supabase) e métricas/agregações
    export/           # Geração de Excel
    supabase/         # Clients browser/server/middleware + tipos do banco
supabase/migrations/  # Schema SQL (tabelas, RLS, índices, triggers)
scripts/seed.mjs      # Dados de demonstração
```
