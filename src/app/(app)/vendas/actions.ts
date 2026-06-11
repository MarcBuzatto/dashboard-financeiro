"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getClienteById } from "@/lib/data/clientes";
import { computeSaleAmounts } from "@/lib/domain/calc";
import { parseDecimalBR } from "@/lib/domain/number";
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
    valor_original_ml: parseDecimalBR(formData.get("valor_original_ml")),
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

  const supabase = await createClient();
  // Defesa em profundidade: confirma a sessão e fixa o dono do registro.
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Não autorizado." };

  // Snapshot dos percentuais do cliente NO MOMENTO da venda (seção 3.2).
  const cliente = await getClienteById(input.cliente_id);
  if (!cliente) return { ok: false, error: "Cliente não encontrado." };
  const amounts = computeSaleAmounts(
    input.valor_original_ml,
    cliente.percentual_custo,
    cliente.percentual_cobranca
  );

  const { error } = await supabase.from("vendas").insert({
    user_id: user.id,
    cliente_id: input.cliente_id,
    descricao_produto: input.descricao_produto,
    link_ml: input.link_ml,
    valor_original_ml: input.valor_original_ml,
    valor_custo: amounts.valorCusto,
    valor_cobrado: amounts.valorCobrado,
    lucro: amounts.lucro,
    percentual_custo_snapshot: cliente.percentual_custo,
    percentual_cobranca_snapshot: cliente.percentual_cobranca,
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
 * Atualiza uma venda preservando o snapshot de percentuais:
 * - cliente inalterado: usa os percentuais snapshot salvos (exatos, sem drift);
 * - cliente trocado: re-snapshot com os percentuais atuais do novo cliente,
 *   mantendo cliente exibido e margem coerentes.
 */
export async function updateVenda(id: string, formData: FormData): Promise<ActionResult> {
  const input = parseVendaForm(formData);
  const errors = validateVenda(input);
  if (hasErrors(errors)) return { ok: false, error: Object.values(errors)[0] };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Não autorizado." };

  const { data: atual, error: fetchError } = await supabase
    .from("vendas")
    .select(
      "cliente_id, valor_original_ml, valor_custo, valor_cobrado, percentual_custo_snapshot, percentual_cobranca_snapshot"
    )
    .eq("id", id)
    .maybeSingle();
  if (fetchError || !atual) return { ok: false, error: "Venda não encontrada." };

  let pctCusto: number;
  let pctCobranca: number;

  if (input.cliente_id !== atual.cliente_id) {
    // Troca de cliente: re-snapshot com os percentuais atuais do novo cliente.
    const novoCliente = await getClienteById(input.cliente_id);
    if (!novoCliente) return { ok: false, error: "Cliente não encontrado." };
    pctCusto = novoCliente.percentual_custo;
    pctCobranca = novoCliente.percentual_cobranca;
  } else if (
    atual.percentual_custo_snapshot != null &&
    atual.percentual_cobranca_snapshot != null
  ) {
    pctCusto = atual.percentual_custo_snapshot;
    pctCobranca = atual.percentual_cobranca_snapshot;
  } else {
    // Venda antiga sem snapshot persistido: deriva dos valores salvos.
    pctCusto = (atual.valor_custo / atual.valor_original_ml) * 100;
    pctCobranca = (atual.valor_cobrado / atual.valor_original_ml) * 100;
  }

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
      percentual_custo_snapshot: pctCusto,
      percentual_cobranca_snapshot: pctCobranca,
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
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Não autorizado." };

  const { error } = await supabase.from("vendas").update({ status }).eq("id", id);
  if (error) return { ok: false, error: "Não foi possível atualizar o status." };
  revalidatePath("/vendas");
  revalidatePath("/");
  return { ok: true };
}

export async function deleteVenda(id: string): Promise<ActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Não autorizado." };

  const { error } = await supabase.from("vendas").delete().eq("id", id);
  if (error) return { ok: false, error: "Não foi possível excluir a venda." };
  revalidatePath("/vendas");
  revalidatePath("/");
  return { ok: true };
}
