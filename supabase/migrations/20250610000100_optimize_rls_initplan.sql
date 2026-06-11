-- ============================================================================
-- Otimização das RLS policies: usar (select auth.uid()) em vez de auth.uid().
-- O Postgres avalia a subquery uma única vez (initPlan) em vez de por linha,
-- melhorando a performance em escala. Recomendação do linter do Supabase:
-- https://supabase.com/docs/guides/database/postgres/row-level-security#call-functions-with-select
-- ============================================================================

drop policy "clientes_select_own" on public.clientes;
drop policy "clientes_insert_own" on public.clientes;
drop policy "clientes_update_own" on public.clientes;
drop policy "clientes_delete_own" on public.clientes;
drop policy "vendas_select_own" on public.vendas;
drop policy "vendas_insert_own" on public.vendas;
drop policy "vendas_update_own" on public.vendas;
drop policy "vendas_delete_own" on public.vendas;

create policy "clientes_select_own" on public.clientes
  for select using ((select auth.uid()) = user_id);
create policy "clientes_insert_own" on public.clientes
  for insert with check ((select auth.uid()) = user_id);
create policy "clientes_update_own" on public.clientes
  for update using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "clientes_delete_own" on public.clientes
  for delete using ((select auth.uid()) = user_id);

create policy "vendas_select_own" on public.vendas
  for select using ((select auth.uid()) = user_id);
create policy "vendas_insert_own" on public.vendas
  for insert with check ((select auth.uid()) = user_id);
create policy "vendas_update_own" on public.vendas
  for update using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "vendas_delete_own" on public.vendas
  for delete using ((select auth.uid()) = user_id);
