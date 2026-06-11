/**
 * Construção das abas da exportação Excel (seção 7.3).
 * As funções `build*Rows` são puras (retornam matrizes) e testáveis; a escrita
 * do arquivo .xlsx fica em `exportToXlsx`, que usa SheetJS no browser.
 */
import {
  resumoFinanceiro,
  agruparPorCliente,
} from "@/lib/data/metrics";
import { statusLabel } from "@/lib/domain/status";
import type { VendaComCliente } from "@/lib/domain/types";

type Row = (string | number)[];

export function buildResumoRows(vendas: VendaComCliente[]): Row[] {
  const r = resumoFinanceiro(vendas);
  return [
    ["Métrica", "Valor"],
    ["Faturamento", r.faturamento],
    ["Custo", r.custo],
    ["Lucro", r.lucro],
    ["Quantidade de vendas", r.quantidade],
    ["Ticket médio de lucro", r.ticketMedioLucro],
    ["Margem (%)", r.margem],
  ];
}

export function buildVendasRows(vendas: VendaComCliente[]): Row[] {
  const header: Row = [
    "Data do pedido",
    "Cliente",
    "Produto",
    "Valor ML",
    "Custo",
    "Cobrado",
    "Lucro",
    "Status",
  ];
  const rows = vendas.map((v): Row => [
    v.data_pedido,
    v.cliente?.nome ?? "—",
    v.descricao_produto,
    v.valor_original_ml,
    v.valor_custo,
    v.valor_cobrado,
    v.lucro,
    statusLabel(v.status),
  ]);
  return [header, ...rows];
}

export function buildPorClienteRows(vendas: VendaComCliente[]): Row[] {
  const header: Row = ["Cliente", "Qtd vendas", "Faturamento", "Custo", "Lucro", "Margem (%)"];
  const rows = agruparPorCliente(vendas).map((c): Row => [
    c.nome,
    c.quantidade,
    c.faturamento,
    c.custo,
    c.lucro,
    c.margem,
  ]);
  return [header, ...rows];
}

/** Pendências: vendas com status Pedido feito ou Com problema (seção 7.3). */
export function buildPendenciasRows(vendas: VendaComCliente[]): Row[] {
  const header: Row = ["Data do pedido", "Cliente", "Produto", "Valor cobrado", "Status"];
  const pendentes = vendas.filter(
    (v) => v.status === "pedido_feito" || v.status === "com_problema"
  );
  const rows = pendentes.map((v): Row => [
    v.data_pedido,
    v.cliente?.nome ?? "—",
    v.descricao_produto,
    v.valor_cobrado,
    statusLabel(v.status),
  ]);
  return [header, ...rows];
}

export interface ExportMeta {
  clienteNome?: string;
  periodoLabel: string;
}

/** Nome de arquivo sugerido: dashboard_[cliente_ou_todos]_[periodo].xlsx */
export function buildFilename(meta: ExportMeta): string {
  const slug = (s: string) =>
    s
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .replace(/[^a-zA-Z0-9]+/g, "_")
      .replace(/^_+|_+$/g, "")
      .toLowerCase();
  const cliente = meta.clienteNome ? slug(meta.clienteNome) : "todos";
  return `dashboard_${cliente}_${slug(meta.periodoLabel)}.xlsx`;
}

/** Monta e baixa o arquivo .xlsx no browser. */
export async function exportToXlsx(vendas: VendaComCliente[], meta: ExportMeta): Promise<void> {
  const XLSX = await import("xlsx");
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.aoa_to_sheet(buildResumoRows(vendas)),
    "Resumo"
  );
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.aoa_to_sheet(buildVendasRows(vendas)),
    "Vendas"
  );
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.aoa_to_sheet(buildPorClienteRows(vendas)),
    "Por Cliente"
  );
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.aoa_to_sheet(buildPendenciasRows(vendas)),
    "Pendências"
  );
  XLSX.writeFile(wb, buildFilename(meta));
}
