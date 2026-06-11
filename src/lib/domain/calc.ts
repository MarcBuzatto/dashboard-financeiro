/**
 * Cálculo de lucro (seção 8.1 da especificação).
 *
 *   valor_custo   = valor_original_ml * (percentual_custo   / 100)
 *   valor_cobrado = valor_original_ml * (percentual_cobranca / 100)
 *   lucro         = valor_cobrado - valor_custo
 *
 * Os valores são arredondados para 2 casas (centavos) porque são persistidos
 * como DECIMAL(10,2). O arredondamento acontece em cada componente para
 * espelhar exatamente o que vai para o banco.
 */
export interface SaleAmounts {
  valorCusto: number;
  valorCobrado: number;
  lucro: number;
}

export function roundMoney(value: number): number {
  // Evita erros de ponto flutuante (ex.: 1.005) antes de fixar em centavos.
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function computeSaleAmounts(
  valorOriginalMl: number,
  percentualCusto: number,
  percentualCobranca: number
): SaleAmounts {
  const valorCusto = roundMoney(valorOriginalMl * (percentualCusto / 100));
  const valorCobrado = roundMoney(valorOriginalMl * (percentualCobranca / 100));
  const lucro = roundMoney(valorCobrado - valorCusto);
  return { valorCusto, valorCobrado, lucro };
}

/** % de lucro sobre o faturamento. Retorna 0 quando não há faturamento. */
export function profitMargin(faturamento: number, lucro: number): number {
  if (faturamento === 0) return 0;
  return roundMoney((lucro / faturamento) * 100);
}
