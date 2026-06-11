-- ============================================================================
-- Dashboard Financeiro & Controle de Clientes — Schema inicial
-- Seção 3 da especificação. Todas as tabelas têm RLS por usuário autenticado.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- Enum de status de venda (seção 4.3). Transição livre entre status.
-- ----------------------------------------------------------------------------
create type sale_status as enum (
  'pedido_feito',
  'pago_cliente',
  'repassado_fornecedor',
  'entregue',
  'cancelado',
  'com_problema'
);

-- ----------------------------------------------------------------------------
-- Tabela: clientes (seção 3.1)
-- ----------------------------------------------------------------------------
create table public.clientes (
  id                  uuid primary key default gen_random_uuid(),
  user_id             uuid not null references auth.users (id) on delete cascade,
  nome                text not null check (char_length(trim(nome)) >= 3),
  telefone            text,
  chave_pix           text,
  percentual_custo    numeric(5, 2) not null check (percentual_custo between 0 and 100),
  percentual_cobranca numeric(5, 2) not null check (percentual_cobranca between 0 and 100),
  notas               text,
  ativo               boolean not null default true,
  criado_em           timestamptz not null default now()
);

create index clientes_user_ativo_idx on public.clientes (user_id, ativo);

-- ----------------------------------------------------------------------------
-- Tabela: vendas (seção 3.2)
-- valor_custo / valor_cobrado / lucro são SNAPSHOTS concretos calculados no
-- momento do cadastro (seção "Regra de Cálculo Importante"): não são colunas
-- virtuais. Um trigger garante a consistência de `lucro`.
-- ----------------------------------------------------------------------------
create table public.vendas (
  id                       uuid primary key default gen_random_uuid(),
  user_id                  uuid not null references auth.users (id) on delete cascade,
  cliente_id               uuid not null references public.clientes (id) on delete restrict,
  descricao_produto        text not null check (char_length(trim(descricao_produto)) > 0),
  link_ml                  text,
  valor_original_ml        numeric(10, 2) not null check (valor_original_ml > 0),
  valor_custo              numeric(10, 2) not null check (valor_custo >= 0),
  valor_cobrado            numeric(10, 2) not null check (valor_cobrado >= 0),
  lucro                    numeric(10, 2) not null,
  status                   sale_status not null default 'pedido_feito',
  palavras_chave           text[],
  endereco_entrega         text,
  notas                    text,
  data_pedido              date not null check (data_pedido <= current_date),
  data_pagamento_cliente   date,
  data_repasse_fornecedor  date,
  criado_em                timestamptz not null default now()
);

create index vendas_user_data_idx on public.vendas (user_id, data_pedido desc);
create index vendas_cliente_idx on public.vendas (cliente_id);
create index vendas_status_idx on public.vendas (user_id, status);
create index vendas_palavras_idx on public.vendas using gin (palavras_chave);

-- ----------------------------------------------------------------------------
-- Garantia de integridade financeira: lucro = valor_cobrado - valor_custo.
-- O app envia os snapshots; o banco recalcula `lucro` para nunca divergir.
-- ----------------------------------------------------------------------------
create or replace function public.enforce_lucro()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.lucro := round(new.valor_cobrado - new.valor_custo, 2);
  return new;
end;
$$;

create trigger vendas_enforce_lucro
  before insert or update on public.vendas
  for each row execute function public.enforce_lucro();

-- ----------------------------------------------------------------------------
-- Preenche user_id automaticamente com o usuário autenticado, evitando
-- spoofing de dono na inserção.
-- ----------------------------------------------------------------------------
create or replace function public.set_user_id()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.user_id is null then
    new.user_id := auth.uid();
  end if;
  return new;
end;
$$;

create trigger clientes_set_user_id
  before insert on public.clientes
  for each row execute function public.set_user_id();

create trigger vendas_set_user_id
  before insert on public.vendas
  for each row execute function public.set_user_id();

-- ----------------------------------------------------------------------------
-- Row Level Security: cada usuário só enxerga e manipula seus próprios dados.
-- ----------------------------------------------------------------------------
alter table public.clientes enable row level security;
alter table public.vendas enable row level security;

-- Observação: as policies abaixo são otimizadas para `(select auth.uid())`
-- na migration 20250610000100_optimize_rls_initplan.sql.
create policy "clientes_select_own" on public.clientes
  for select using (auth.uid() = user_id);
create policy "clientes_insert_own" on public.clientes
  for insert with check (auth.uid() = user_id);
create policy "clientes_update_own" on public.clientes
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "clientes_delete_own" on public.clientes
  for delete using (auth.uid() = user_id);

create policy "vendas_select_own" on public.vendas
  for select using (auth.uid() = user_id);
create policy "vendas_insert_own" on public.vendas
  for insert with check (auth.uid() = user_id);
create policy "vendas_update_own" on public.vendas
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "vendas_delete_own" on public.vendas
  for delete using (auth.uid() = user_id);
