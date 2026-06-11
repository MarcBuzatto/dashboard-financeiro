"use server";

import { getVendas } from "@/lib/data/vendas";
import type { VendaComCliente } from "@/lib/domain/types";

export interface ExportScope {
  clienteId?: string;
  /** "mes" | "ano" | "tudo" */
  tipo: "mes" | "ano" | "tudo";
  year?: number;
  month?: number;
}

/**
 * Busca, no servidor (sob RLS), as vendas para exportação conforme o escopo
 * e período escolhidos no modal (seção 7.2).
 */
export async function fetchExportRows(scope: ExportScope): Promise<VendaComCliente[]> {
  return getVendas({
    clienteId: scope.clienteId,
    year: scope.tipo === "tudo" ? undefined : scope.year,
    month: scope.tipo === "mes" ? scope.month : undefined,
  });
}
