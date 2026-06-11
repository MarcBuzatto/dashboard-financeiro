"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getClienteById } from "@/lib/data/clientes";
import { computeSaleAmounts } from "@/lib/domain/calc";
import { validateVenda, hasErrors } from "@/lib/domain/validation";
import { SALE_STATUSES, type SaleStatus } from "@/lib/domain/status";
import type { VendaInput } from "@/lib/domain/types";

export interface ActionResult {
  ok: boolean;
  error?: string;
}

function trimOrNull(v: FormDataEntryValue | null): string | null {
  const s = v ? String(v).trim() : "";
  return s.length > 0 ? s : null;
}

function parsePalavrasChave(v: FormDataEntryValue | null): string[] {
  if (!v) return [];
  return String(v)
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

function parseStatus(v: FormDataEntryValue | null): SaleStatus {
  const s = String(v ?? "");
  return (SALE_STATUSES as readonly string[]).includes(s) ? (s as SaleStatus) : "pedido_feito";
}

function parseVendaForm(formData: FormData): VendaInput {
  return {
    cliente_id: String(formData.get("cliente_id") ?? ""),
    descricao_produto: String(formData.get("descricao_produto") ?? "").trim(),
    link_ml: trimOrNull(formData.get("link_ml")),
    valor_original_ml: Number(String(formData.get("valor_original_ml") ?? "").replace(",", ".")),
    status: parseStatus(formData.get("status")),
    palavras_chave: parsePalavrasChave(formData.get("palavras_chave")),
    endereco_entrega: trimOrNull(formData.get("endereco_entrega")),
    notas: trimOrNull(formData.get("notas")),
    data_pedido: String(formData.get("data_pedido") ?? ""),
    data_pagamento_cliente: trimOrNull(formData.get("data_pagamento_cliente")),
    data_repasse_fornecedor: trimOrNull(formData.get("data_repasse_fornecedor")),
  };
}

export async function createVenda(formData: FormData): Promise<ActionResult> {
  const input = parseVendaForm(formData);
  const errors = validateVenda(input);
  if (hasErrors(errors)) return { ok: false, error: Object.values(errors)[0] };

  // Snapshot dos percentuais do cliente NO MOMENTO da venda (seção 3.2).
  const cliente = await getClienteById(input.cliente_id);
  if (!cliente) return { ok: false, error: "Cliente não encontrado." };
  const amounts = computeSaleAmounts(
    input.valor_original_ml,
    cliente.percentual_custo,
    cliente.percentual_cobranca
  );

  const supabase = await createClient();
  const { error } = await supabase.from("vendas").insert({
    cliente_id: input.cliente_id,
    descricao_produto: input.descricao_produto,
    link_ml: input.link_ml,
    valor_original_ml: input.valor_original_ml,
    valor_custo: amounts.valorCusto,
    valor_cobrado: amounts.valorCobrado,
    lucro: amounts.lucro,
    status: input.status,
    palavras_chave: input.palavras_chave,
    endereco_entrega: input.endereco_entrega,
    notas: input.notas,
    data_pedido: input.data_pedido,
    data_pagamento_cliente: input.data_pagamento_cliente,
    data_repasse_fornecedor: input.data_repasse_fornecedor,
  });
  if (error) return { ok: false, error: "Não foi possível registrar a venda." };

  revalidatePath("/vendas");
  revalidatePath("/");
  revalidatePath(`/clientes/${input.cliente_id}`);
  return { ok: true };
}

/**
 * Atualiza uma venda. Os valores snapshot (custo/cobrado/lucro) NÃO são
 * recalculados a partir do cliente — apenas se o valor_original_ml mudar, e
 * ainda assim usando os percentuais originais da venda para preservar histórico.
 */
export async function updateVenda(id: string, formData: FormData): Promise<ActionResult> {
  const input = parseVendaForm(formData);
  const errors = validateVenda(input);
  if (hasErrors(errors)) return { ok: false, error: Object.values(errors)[0] };

  const supabase = await createClient();
  const { data: atual, error: fetchError } = await supabase
    .from("vendas")
    .select("valor_original_ml, valor_custo, valor_cobrado")
    .eq("id", id)
    .maybeSingle();
  if (fetchError || !atual) return { ok: false, error: "Venda não encontrada." };

  // Mantém os percentuais snapshot derivando-os dos valores originais salvos.
  const pctCusto = (atual.valor_custo / atual.valor_original_ml) * 100;
  const pctCobranca = (atual.valor_cobrado / atual.valor_original_ml) * 100;
  const amounts = computeSaleAmounts(input.valor_original_ml, pctCusto, pctCobranca);

  const { error } = await supabase
    .from("vendas")
    .update({
      cliente_id: input.cliente_id,
      descricao_produto: input.descricao_produto,
      link_ml: input.link_ml,
      valor_original_ml: input.valor_original_ml,
      valor_custo: amounts.valorCusto,
      valor_cobrado: amounts.valorCobrado,
      lucro: amounts.lucro,
      status: input.status,
      palavras_chave: input.palavras_chave,
      endereco_entrega: input.endereco_entrega,
      notas: input.notas,
      data_pedido: input.data_pedido,
      data_pagamento_cliente: input.data_pagamento_cliente,
      data_repasse_fornecedor: input.data_repasse_fornecedor,
    })
    .eq("id", id);
  if (error) return { ok: false, error: "Não foi possível atualizar a venda." };

  revalidatePath("/vendas");
  revalidatePath("/");
  revalidatePath(`/clientes/${input.cliente_id}`);
  return { ok: true };
}

/** Atualização rápida de status a partir das listas (transição livre — 4.3). */
export async function updateVendaStatus(id: string, status: SaleStatus): Promise<ActionResult> {
  if (!(SALE_STATUSES as readonly string[]).includes(status)) {
    return { ok: false, error: "Status inválido." };
  }
  const supabase = await createClient();
  const { error } = await supabase.from("vendas").update({ status }).eq("id", id);
  if (error) return { ok: false, error: "Não foi possível atualizar o status." };
  revalidatePath("/vendas");
  revalidatePath("/");
  return { ok: true };
}

export async function deleteVenda(id: string): Promise<ActionResult> {
  const supabase = await createClient();
  const { error } = await supabase.from("vendas").delete().eq("id", id);
  if (error) return { ok: false, error: "Não foi possível excluir a venda." };
  revalidatePath("/vendas");
  revalidatePath("/");
  return { ok: true };
}
