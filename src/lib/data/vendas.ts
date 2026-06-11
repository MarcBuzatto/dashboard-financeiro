import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { VendaComCliente } from "@/lib/domain/types";
import type { SaleStatus } from "@/lib/domain/status";

export interface VendaFilters {
  clienteId?: string;
  status?: SaleStatus;
  /** Ano e mês (1-12) para filtrar por data_pedido. */
  year?: number;
  month?: number;
  palavraChave?: string;
}

const SELECT = "*, cliente:clientes(id, nome)";

export async function getVendas(filters: VendaFilters = {}): Promise<VendaComCliente[]> {
  const supabase = await createClient();
  let query = supabase
    .from("vendas")
    .select(SELECT)
    .order("data_pedido", { ascending: false })
    .order("criado_em", { ascending: false });

  if (filters.clienteId) query = query.eq("cliente_id", filters.clienteId);
  if (filters.status) query = query.eq("status", filters.status);
  if (filters.palavraChave) query = query.contains("palavras_chave", [filters.palavraChave]);

  if (filters.year && filters.month) {
    const start = `${filters.year}-${String(filters.month).padStart(2, "0")}-01`;
    const end =
      filters.month === 12
        ? `${filters.year + 1}-01-01`
        : `${filters.year}-${String(filters.month + 1).padStart(2, "0")}-01`;
    query = query.gte("data_pedido", start).lt("data_pedido", end);
  } else if (filters.year) {
    query = query.gte("data_pedido", `${filters.year}-01-01`).lt("data_pedido", `${filters.year + 1}-01-01`);
  }

  const { data, error } = await query;
  if (error) throw error;
  return (data ?? []) as VendaComCliente[];
}

export async function getVendaById(id: string): Promise<VendaComCliente | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("vendas").select(SELECT).eq("id", id).maybeSingle();
  if (error) throw error;
  return (data as VendaComCliente) ?? null;
}

/** Anos distintos com vendas, para alimentar seletores de período. */
export async function getAnosComVendas(): Promise<number[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("vendas")
    .select("data_pedido")
    .order("data_pedido", { ascending: false });
  if (error) throw error;
  const anos = new Set<number>();
  for (const row of data ?? []) {
    anos.add(Number((row.data_pedido as string).slice(0, 4)));
  }
  if (anos.size === 0) anos.add(new Date().getFullYear());
  return [...anos].sort((a, b) => b - a);
}
