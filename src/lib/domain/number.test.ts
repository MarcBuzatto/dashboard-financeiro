import { describe, it, expect } from "vitest";
import { parseDecimalBR } from "./number";

describe("parseDecimalBR", () => {
  it("trata ponto como separador de milhar quando não há vírgula", () => {
    expect(parseDecimalBR("2.500")).toBe(2500);
    expect(parseDecimalBR("1.234.567")).toBe(1234567);
  });

  it("trata vírgula como separador decimal", () => {
    expect(parseDecimalBR("1234,56")).toBe(1234.56);
    expect(parseDecimalBR("33,33")).toBe(33.33);
  });

  it("trata ponto+vírgula como milhar+decimal pt-BR", () => {
    expect(parseDecimalBR("1.234,56")).toBe(1234.56);
    expect(parseDecimalBR("2.500,00")).toBe(2500);
  });

  it("trata ponto isolado fora do padrão de milhar como decimal", () => {
    expect(parseDecimalBR("2.5")).toBe(2.5);
    expect(parseDecimalBR("33.33")).toBe(33.33);
    expect(parseDecimalBR("0.5")).toBe(0.5);
  });

  it("aceita inteiros simples", () => {
    expect(parseDecimalBR("500")).toBe(500);
    expect(parseDecimalBR("50")).toBe(50);
  });

  it("ignora espaços e símbolo de moeda", () => {
    expect(parseDecimalBR(" R$ 2.500,00 ")).toBe(2500);
  });

  it("retorna NaN para entrada vazia ou inválida", () => {
    expect(parseDecimalBR("")).toBeNaN();
    expect(parseDecimalBR(null)).toBeNaN();
    expect(parseDecimalBR(undefined)).toBeNaN();
    expect(parseDecimalBR("abc")).toBeNaN();
  });
});
