import { describe, it, expect } from "vitest";
import {
  resumoFinanceiro,
  metricasMes,
  rankingClientes,
  pendenciasFinanceiras,
  agruparPorStatus,
  agruparPorCliente,
  resumoAnual,
} from "./metrics";
import type { VendaComCliente } from "@/lib/domain/types";
import type { SaleStatus } from "@/lib/domain/status";

let seq = 0;
function venda(
  over: Partial<VendaComCliente> & {
    cliente_id: string;
    valor_cobrado: number;
    valor_custo: number;
    status: SaleStatus;
    data_pedido: string;
  }
): VendaComCliente {
  seq += 1;
  return {
    id: `v${seq}`,
    user_id: "u1",
    descricao_produto: "Produto",
    link_ml: null,
    valor_original_ml: over.valor_cobrado * 2,
    lucro: Number((over.valor_cobrado - over.valor_custo).toFixed(2)),
    percentual_custo_snapshot: null,
    percentual_cobranca_snapshot: null,
    palavras_chave: null,
    endereco_entrega: null,
    notas: null,
    data_pagamento_cliente: null,
    data_repasse_fornecedor: null,
    criado_em: "2025-06-01T00:00:00Z",
    cliente: { id: over.cliente_id, nome: `Cliente ${over.cliente_id}` },
    ...over,
  };
}

describe("resumoFinanceiro", () => {
  it("ignora vendas canceladas (seção 8.2)", () => {
    const vendas = [
      venda({ cliente_id: "a", valor_cobrado: 100, valor_custo: 60, status: "entregue", data_pedido: "2025-06-10" }),
      venda({ cliente_id: "a", valor_cobrado: 999, valor_custo: 1, status: "cancelado", data_pedido: "2025-06-10" }),
    ];
    const r = resumoFinanceiro(vendas);
    expect(r.faturamento).toBe(100);
    expect(r.lucro).toBe(40);
    expect(r.quantidade).toBe(1);
  });

  it("calcula pendente a receber apenas de status pedido_feito", () => {
    const vendas = [
      venda({ cliente_id: "a", valor_cobrado: 100, valor_custo: 60, status: "pedido_feito", data_pedido: "2025-06-10" }),
      venda({ cliente_id: "a", valor_cobrado: 200, valor_custo: 120, status: "pago_cliente", data_pedido: "2025-06-10" }),
    ];
    expect(resumoFinanceiro(vendas).pendenteReceber).toBe(100);
  });
});

describe("metricasMes", () => {
  const vendas = [
    venda({ cliente_id: "a", valor_cobrado: 100, valor_custo: 60, status: "entregue", data_pedido: "2025-06-10" }),
    venda({ cliente_id: "a", valor_cobrado: 50, valor_custo: 30, status: "pedido_feito", data_pedido: "2025-06-15" }),
    venda({ cliente_id: "a", valor_cobrado: 70, valor_custo: 40, status: "pago_cliente", data_pedido: "2025-06-20" }),
    venda({ cliente_id: "a", valor_cobrado: 999, valor_custo: 1, status: "entregue", data_pedido: "2025-05-10" }),
  ];

  it("soma só o mês corrente e exclui cancelados", () => {
    const m = metricasMes(vendas, 2025, 6);
    expect(m.faturamento).toBe(220);
    expect(m.lucro).toBe(90);
  });

  it("conta vendas em aberto (pedido_feito + pago_cliente)", () => {
    expect(metricasMes(vendas, 2025, 6).vendasEmAberto).toBe(2);
  });

  it("total recebido pendente = soma de pedido_feito", () => {
    expect(metricasMes(vendas, 2025, 6).totalRecebidoPendente).toBe(50);
  });
});

describe("rankingClientes", () => {
  it("ordena por lucro decrescente e agrega por cliente", () => {
    const vendas = [
      venda({ cliente_id: "a", valor_cobrado: 100, valor_custo: 60, status: "entregue", data_pedido: "2025-06-10" }),
      venda({ cliente_id: "a", valor_cobrado: 100, valor_custo: 60, status: "entregue", data_pedido: "2025-06-11" }),
      venda({ cliente_id: "b", valor_cobrado: 300, valor_custo: 100, status: "entregue", data_pedido: "2025-06-12" }),
    ];
    const ranking = rankingClientes(vendas, 2025, 6);
    expect(ranking[0].clienteId).toBe("b");
    expect(ranking[0].lucro).toBe(200);
    expect(ranking[1].lucro).toBe(80);
    expect(ranking[1].quantidade).toBe(2);
  });
});

describe("pendenciasFinanceiras", () => {
  it("separa não pagaram de não repassadas", () => {
    const vendas = [
      venda({ cliente_id: "a", valor_cobrado: 100, valor_custo: 60, status: "pedido_feito", data_pedido: "2025-06-10" }),
      venda({ cliente_id: "b", valor_cobrado: 200, valor_custo: 120, status: "pago_cliente", data_pedido: "2025-06-10" }),
    ];
    const p = pendenciasFinanceiras(vendas);
    expect(p.naoPagaram).toHaveLength(1);
    expect(p.naoPagaram[0].valor).toBe(100);
    expect(p.naoRepassadas).toHaveLength(1);
  });
});

describe("agruparPorStatus", () => {
  it("conta e soma por status, omitindo status sem vendas", () => {
    const vendas = [
      venda({ cliente_id: "a", valor_cobrado: 100, valor_custo: 60, status: "entregue", data_pedido: "2025-06-10" }),
      venda({ cliente_id: "a", valor_cobrado: 50, valor_custo: 30, status: "entregue", data_pedido: "2025-06-10" }),
    ];
    const grupos = agruparPorStatus(vendas);
    expect(grupos).toHaveLength(1);
    expect(grupos[0]).toMatchObject({ status: "entregue", quantidade: 2, valor: 150 });
  });
});

describe("agruparPorCliente", () => {
  it("agrega faturamento/custo/lucro e calcula margem", () => {
    const vendas = [
      venda({ cliente_id: "a", valor_cobrado: 100, valor_custo: 50, status: "entregue", data_pedido: "2025-06-10" }),
    ];
    const grupos = agruparPorCliente(vendas);
    expect(grupos[0].faturamento).toBe(100);
    expect(grupos[0].lucro).toBe(50);
    expect(grupos[0].margem).toBe(50);
  });
});

describe("resumoAnual", () => {
  it("retorna 12 meses, atribuindo cada venda ao seu mês", () => {
    const vendas = [
      venda({ cliente_id: "a", valor_cobrado: 100, valor_custo: 60, status: "entregue", data_pedido: "2025-01-10" }),
      venda({ cliente_id: "a", valor_cobrado: 200, valor_custo: 100, status: "entregue", data_pedido: "2025-12-10" }),
    ];
    const anual = resumoAnual(vendas, 2025);
    expect(anual).toHaveLength(12);
    expect(anual[0].lucro).toBe(40);
    expect(anual[11].lucro).toBe(100);
  });
});
