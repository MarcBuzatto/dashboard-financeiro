"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { validateCliente, hasErrors } from "@/lib/domain/validation";
import { parseDecimalBR } from "@/lib/domain/number";
import { countVendasDoCliente } from "@/lib/data/clientes";
import type { ClienteInput } from "@/lib/domain/types";

export interface ActionResult {
  ok: boolean;
  error?: string;
}

function parseClienteForm(formData: FormData): ClienteInput {
  const toNumber = (v: FormDataEntryValue | null) =>
    v === null || v === "" ? NaN : parseDecimalBR(v);
  const trimOrNull = (v: FormDataEntryValue | null) => {
    const s = v ? String(v).trim() : "";
    return s.length > 0 ? s : null;
  };

  return {
    nome: String(formData.get("nome") ?? "").trim(),
    telefone: trimOrNull(formData.get("telefone")),
    chave_pix: trimOrNull(formData.get("chave_pix")),
    percentual_custo: toNumber(formData.get("percentual_custo")),
    percentual_cobranca: toNumber(formData.get("percentual_cobranca")),
    notas: trimOrNull(formData.get("notas")),
  };
}

export async function createCliente(formData: FormData): Promise<ActionResult> {
  const input = parseClienteForm(formData);
  const errors = validateCliente(input);
  if (hasErrors(errors)) {
    return { ok: false, error: Object.values(errors)[0] };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Não autorizado." };

  const { error } = await supabase.from("clientes").insert({ ...input, user_id: user.id });
  if (error) return { ok: false, error: "Não foi possível salvar o cliente." };

  revalidatePath("/clientes");
  revalidatePath("/");
  return { ok: true };
}

export async function updateCliente(id: string, formData: FormData): Promise<ActionResult> {
  const input = parseClienteForm(formData);
  const errors = validateCliente(input);
  if (hasErrors(errors)) {
    return { ok: false, error: Object.values(errors)[0] };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Não autorizado." };

  const { error } = await supabase.from("clientes").update(input).eq("id", id);
  if (error) return { ok: false, error: "Não foi possível atualizar o cliente." };

  revalidatePath("/clientes");
  revalidatePath(`/clientes/${id}`);
  revalidatePath("/");
  return { ok: true };
}

/**
 * Desativa (soft delete) ou reativa um cliente — seção 8.4.
 * Clientes com vendas nunca são excluídos de fato.
 */
export async function setClienteAtivo(id: string, ativo: boolean): Promise<ActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Não autorizado." };

  const { error } = await supabase.from("clientes").update({ ativo }).eq("id", id);
  if (error) return { ok: false, error: "Não foi possível atualizar o cliente." };
  revalidatePath("/clientes");
  revalidatePath("/");
  return { ok: true };
}

/**
 * Exclui um cliente apenas se ele não tiver vendas associadas; caso contrário,
 * orienta a desativar (seção 8.4).
 */
export async function deleteCliente(id: string): Promise<ActionResult> {
  const vendas = await countVendasDoCliente(id);
  if (vendas > 0) {
    return {
      ok: false,
      error: "Este cliente tem vendas associadas. Desative-o em vez de excluir.",
    };
  }
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Não autorizado." };

  const { error } = await supabase.from("clientes").delete().eq("id", id);
  if (error) return { ok: false, error: "Não foi possível excluir o cliente." };
  revalidatePath("/clientes");
  revalidatePath("/");
  return { ok: true };
}
