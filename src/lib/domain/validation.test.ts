import { describe, it, expect } from "vitest";
import {
  validateCliente,
  validateVenda,
  cobrancaMenorQueCustoAlerta,
  isFutureDate,
} from "./validation";
import { todayISO } from "./datetime";

describe("validateCliente", () => {
  it("aceita um cliente válido", () => {
    const errors = validateCliente({
      nome: "Maria Silva",
      percentual_custo: 50,
      percentual_cobranca: 65,
    });
    expect(errors).toEqual({});
  });

  it("exige nome com no mínimo 3 caracteres", () => {
    expect(validateCliente({ nome: "Jo", percentual_custo: 50, percentual_cobranca: 60 }).nome).toBeDefined();
  });

  it("rejeita percentuais fora de 0–100", () => {
    const errors = validateCliente({
      nome: "Cliente",
      percentual_custo: -1,
      percentual_cobranca: 120,
    });
    expect(errors.percentual_custo).toBeDefined();
    expect(errors.percentual_cobranca).toBeDefined();
  });
});

describe("cobrancaMenorQueCustoAlerta", () => {
  it("alerta quando cobrança < custo", () => {
    expect(cobrancaMenorQueCustoAlerta(60, 50)).not.toBeNull();
  });

  it("não alerta quando cobrança >= custo", () => {
    expect(cobrancaMenorQueCustoAlerta(50, 65)).toBeNull();
  });
});

describe("validateVenda", () => {
  it("aceita uma venda válida", () => {
    const errors = validateVenda({
      cliente_id: "abc",
      descricao_produto: "Fone bluetooth",
      valor_original_ml: 199.9,
      data_pedido: "2025-01-01",
    });
    expect(errors).toEqual({});
  });

  it("rejeita valor original <= 0", () => {
    expect(
      validateVenda({ cliente_id: "a", descricao_produto: "x", valor_original_ml: 0, data_pedido: "2025-01-01" })
        .valor_original_ml
    ).toBeDefined();
  });

  it("rejeita data de pedido futura", () => {
    const future = new Date();
    future.setFullYear(future.getFullYear() + 1);
    const iso = future.toISOString().slice(0, 10);
    expect(
      validateVenda({ cliente_id: "a", descricao_produto: "x", valor_original_ml: 10, data_pedido: iso })
        .data_pedido
    ).toBeDefined();
  });
});

describe("isFutureDate", () => {
  it("detecta data futura", () => {
    expect(isFutureDate("2999-01-01")).toBe(true);
  });
  it("aceita hoje (fuso de negócio)", () => {
    expect(isFutureDate(todayISO())).toBe(false);
  });
  it("compara contra o 'hoje' informado", () => {
    expect(isFutureDate("2025-06-11", "2025-06-10")).toBe(true);
    expect(isFutureDate("2025-06-10", "2025-06-10")).toBe(false);
  });
});
