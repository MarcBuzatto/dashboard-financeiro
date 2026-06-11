import { describe, it, expect } from "vitest";
import {
  buildResumoRows,
  buildVendasRows,
  buildPorClienteRows,
  buildPendenciasRows,
  buildFilename,
} from "./excel";
import type { VendaComCliente } from "@/lib/domain/types";
import type { SaleStatus } from "@/lib/domain/status";

let seq = 0;
function venda(
  cliente_id: string,
  valor_cobrado: number,
  valor_custo: number,
  status: SaleStatus,
  nome = "Cliente"
): VendaComCliente {
  seq += 1;
  return {
    id: `v${seq}`,
    user_id: "u1",
    cliente_id,
    descricao_produto: "Produto",
    link_ml: null,
    valor_original_ml: valor_cobrado * 2,
    valor_custo,
    valor_cobrado,
    lucro: Number((valor_cobrado - valor_custo).toFixed(2)),
    percentual_custo_snapshot: null,
    percentual_cobranca_snapshot: null,
    status,
    palavras_chave: null,
    endereco_entrega: null,
    notas: null,
    data_pedido: "2025-06-10",
    data_pagamento_cliente: null,
    data_repasse_fornecedor: null,
    criado_em: "2025-06-10T00:00:00Z",
    cliente: { id: cliente_id, nome },
  };
}

describe("buildResumoRows", () => {
  it("inclui métricas e ignora cancelados", () => {
    const rows = buildResumoRows([
      venda("a", 100, 60, "entregue"),
      venda("a", 999, 1, "cancelado"),
    ]);
    expect(rows[0]).toEqual(["Métrica", "Valor"]);
    expect(rows).toContainEqual(["Faturamento", 100]);
    expect(rows).toContainEqual(["Lucro", 40]);
  });
});

describe("buildVendasRows", () => {
  it("tem cabeçalho + uma linha por venda", () => {
    const rows = buildVendasRows([venda("a", 100, 60, "entregue")]);
    expect(rows).toHaveLength(2);
    expect(rows[0][0]).toBe("Data do pedido");
    expect(rows[1][7]).toBe("Entregue");
  });
});

describe("buildPorClienteRows", () => {
  it("agrega por cliente", () => {
    const rows = buildPorClienteRows([
      venda("a", 100, 50, "entregue", "Ana"),
      venda("a", 100, 50, "entregue", "Ana"),
    ]);
    expect(rows).toHaveLength(2);
    expect(rows[1][1]).toBe(2); // qtd
    expect(rows[1][2]).toBe(200); // faturamento
  });
});

describe("buildPendenciasRows", () => {
  it("inclui apenas pedido_feito e com_problema", () => {
    const rows = buildPendenciasRows([
      venda("a", 100, 60, "pedido_feito"),
      venda("a", 100, 60, "entregue"),
      venda("a", 100, 60, "com_problema"),
    ]);
    expect(rows).toHaveLength(3); // header + 2 pendências
  });
});

describe("buildFilename", () => {
  it("usa 'todos' quando não há cliente", () => {
    expect(buildFilename({ periodoLabel: "Junho 2025" })).toBe("dashboard_todos_junho_2025.xlsx");
  });
  it("normaliza acentos do nome do cliente", () => {
    expect(buildFilename({ clienteNome: "João Pédro", periodoLabel: "2025" })).toBe(
      "dashboard_joao_pedro_2025.xlsx"
    );
  });
});
