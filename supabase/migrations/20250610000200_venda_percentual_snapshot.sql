-- ============================================================================
-- Persiste os percentuais do cliente como SNAPSHOT na própria venda.
-- Antes, o updateVenda re-derivava os percentuais a partir dos valores já
-- arredondados (perda de precisão / drift de centavos) e, ao trocar o cliente,
-- mantinha a margem do cliente antigo. Com os percentuais salvos, o snapshot é
-- exato e a edição é consistente.
-- Colunas nullable para compatibilidade com vendas pré-existentes.
-- ============================================================================

alter table public.vendas
  add column percentual_custo_snapshot    numeric(5, 2),
  add column percentual_cobranca_snapshot numeric(5, 2);

-- Backfill: deriva dos valores já gravados (melhor esforço para vendas antigas).
update public.vendas
set
  percentual_custo_snapshot = round(valor_custo / valor_original_ml * 100, 2),
  percentual_cobranca_snapshot = round(valor_cobrado / valor_original_ml * 100, 2)
where percentual_custo_snapshot is null
  and valor_original_ml > 0;
