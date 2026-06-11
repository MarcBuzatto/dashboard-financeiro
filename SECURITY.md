# Relatório de Auditoria de Segurança

Auditoria com mentalidade adversarial executada contra o próprio sistema, em
ambiente local/de teste. Data: 2026-06-11.

## Resumo

| Área | Resultado |
| --- | --- |
| Row Level Security (Supabase) | ✅ Habilitado em todas as tabelas; advisors sem lints |
| Secrets no código/git | ✅ Nenhum; somente variáveis de ambiente, `.env*` no `.gitignore` |
| Dependências (`npm audit`) | ⚠️ `xlsx` corrigido; advisories residuais do Next 14 documentados |
| Validação de entrada | ✅ Client + server (Server Actions) e constraints no banco |
| Autenticação/sessão | ✅ Supabase Auth + cookies httpOnly via `@supabase/ssr` |
| Controle de acesso | ✅ RLS por `user_id`; middleware protege rotas |

## 1. Controle de acesso e RLS

- **Todas as tabelas** (`clientes`, `vendas`) têm RLS habilitado.
- Políticas restringem `select/insert/update/delete` a `auth.uid() = user_id`.
- Trigger `set_user_id()` força `user_id = auth.uid()` na inserção, impedindo
  _spoofing_ de dono mesmo que o cliente envie outro `user_id`.
- Políticas usam `(select auth.uid())` (otimização de performance _initplan_).
- O middleware (`src/middleware.ts`) redireciona requisições não autenticadas
  para `/login`; o layout autenticado revalida o usuário no servidor.
- **Supabase Security Advisor: 0 lints.**

## 2. Secrets

- Nenhuma credencial hardcoded. URL e chave do Supabase vêm de variáveis de
  ambiente (`NEXT_PUBLIC_SUPABASE_*`).
- `.env`, `.env*.local` e `supabase/.env` estão no `.gitignore`.
- A chave usada no browser é a **publishable/anon key**, projetada para ser
  pública e protegida por RLS. A `service_role` só é usada no script de seed
  (server-side) e nunca é exposta ao client.

## 3. Dependências (`npm audit`)

- **`xlsx` (SheetJS)**: a versão publicada no npm (0.18.5) tinha _Prototype
  Pollution_ e _ReDoS_. **Corrigido** instalando a versão mantida do CDN oficial
  da SheetJS (`xlsx@0.20.3`). Além disso, o app apenas **gera** planilhas
  (`aoa_to_sheet`/`writeFile`) e nunca faz _parse_ de arquivos não confiáveis,
  então o vetor de ataque (leitura de arquivos maliciosos) não se aplica.
- **Next.js 14.x**: o `npm audit` lista advisories cujo _fix_ é o Next 16 (major,
  fora do escopo da especificação, que fixa Next 14). **Risco mitigado/não
  aplicável** porque o app não usa as features vulneráveis:
  - _Image Optimization DoS / cache_: não usamos `next/image` com `remotePatterns`.
  - _SSRF via WebSocket upgrades_: não há upgrades de WebSocket.
  - _Middleware/Proxy bypass (Pages Router i18n)_: usamos App Router, sem i18n.
  - _Cache poisoning RSC_: páginas são `force-dynamic` e autenticadas.
  - Recomendação: migrar para Next 15/16 em uma evolução futura.

## 4. OWASP Top 10 (checklist aplicado)

- **Injeção (SQL)**: uso exclusivo do query builder parametrizado do
  supabase-js; nenhuma concatenação de SQL com entrada do usuário.
- **Quebra de autenticação**: sessão via Supabase Auth com cookies seguros;
  rotas protegidas por middleware + verificação server-side.
- **Controle de acesso quebrado**: RLS no banco é a última linha de defesa,
  independente do código da aplicação.
- **XSS**: React escapa saída por padrão; não há `dangerouslySetInnerHTML`.
- **CSRF**: mutações via Server Actions do Next (tokens internos) e cookies
  `SameSite`; signout via POST.
- **Exposição de dados sensíveis**: nenhum dado em query string; erros retornam
  mensagens genéricas, sem stack trace ao usuário.
- **Validação de entrada**: dupla — `validateCliente`/`validateVenda` no
  client e no server, mais `CHECK constraints` no banco (percentuais 0–100,
  valores > 0, `data_pedido <= current_date`, nome ≥ 3 chars).
- **Configuração insegura**: sem credenciais default; HTTPS no deploy (Vercel).

## 5. Validações reforçadas no banco

- `clientes.nome`: mínimo 3 caracteres.
- `clientes.percentual_custo/cobranca`: entre 0 e 100.
- `vendas.valor_original_ml > 0`; `valor_custo/cobrado >= 0`.
- `vendas.data_pedido <= current_date` (sem datas futuras).
- `vendas.cliente_id` com `on delete restrict` (impede excluir cliente com
  vendas — soft delete via `ativo=false`).
- Trigger `enforce_lucro()` garante `lucro = valor_cobrado − valor_custo`.

## Itens de atenção (aceitos)

1. Advisories do Next 14 (acima) — aceitos enquanto a spec fixa Next 14.
2. Índices marcados como "não usados" pelo advisor são esperados (banco recém
   criado, sem tráfego); passarão a ser usados com dados reais.
