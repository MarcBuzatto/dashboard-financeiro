import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { Cliente } from "@/lib/domain/types";

export async function getClientes(options?: { includeInactive?: boolean }): Promise<Cliente[]> {
  const supabase = await createClient();
  let query = supabase.from("clientes").select("*").order("nome", { ascending: true });
  if (!options?.includeInactive) {
    query = query.eq("ativo", true);
  }
  const { data, error } = await query;
  if (error) throw error;
  return data ?? [];
}

export async function getClienteById(id: string): Promise<Cliente | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("clientes").select("*").eq("id", id).maybeSingle();
  if (error) throw error;
  return data;
}

/** Conta vendas associadas a um cliente (usado para impedir exclusão — seção 8.4). */
export async function countVendasDoCliente(clienteId: string): Promise<number> {
  const supabase = await createClient();
  const { count, error } = await supabase
    .from("vendas")
    .select("id", { count: "exact", head: true })
    .eq("cliente_id", clienteId);
  if (error) throw error;
  return count ?? 0;
}
