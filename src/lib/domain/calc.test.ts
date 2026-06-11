import { describe, it, expect } from "vitest";
import { computeSaleAmounts, profitMargin, roundMoney } from "./calc";

describe("computeSaleAmounts", () => {
  it("calcula o exemplo da especificação (R$500, 50%, 65%)", () => {
    const { valorCusto, valorCobrado, lucro } = computeSaleAmounts(500, 50, 65);
    expect(valorCusto).toBe(250);
    expect(valorCobrado).toBe(325);
    expect(lucro).toBe(75);
  });

  it("calcula o exemplo da seção 8.1 (R$500, 50%, 60%)", () => {
    const { lucro } = computeSaleAmounts(500, 50, 60);
    expect(lucro).toBe(50);
  });

  it("arredonda para centavos como o DECIMAL(10,2) do banco", () => {
    const { valorCusto } = computeSaleAmounts(99.99, 33.33, 50);
    // 99.99 * 0.3333 = 33.3266... -> 33.33
    expect(valorCusto).toBe(33.33);
  });

  it("aceita lucro negativo quando a cobrança é menor que o custo", () => {
    const { lucro } = computeSaleAmounts(100, 60, 50);
    expect(lucro).toBe(-10);
  });
});

describe("roundMoney", () => {
  it("arredonda meio centavo para cima", () => {
    expect(roundMoney(1.005)).toBe(1.01);
  });
});

describe("profitMargin", () => {
  it("retorna a margem percentual sobre o faturamento", () => {
    expect(profitMargin(325, 75)).toBeCloseTo(23.08, 2);
  });

  it("retorna 0 quando não há faturamento", () => {
    expect(profitMargin(0, 0)).toBe(0);
  });
});
