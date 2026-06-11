/**
 * Parsing robusto de números no formato pt-BR.
 *
 * O usuário digita em campos de texto (inputMode="decimal"), então pode usar
 * vírgula como decimal e ponto como separador de milhar. `Number()` puro
 * interpreta errado: `Number("2.500")` = 2.5 (deveria ser 2500). Esta função
 * normaliza antes de converter.
 *
 * Regras:
 * - Se há vírgula: ela é o separador decimal; pontos são milhar.
 *   "1.234,56" -> 1234.56 ; "1234,56" -> 1234.56
 * - Sem vírgula, mas com pontos em grupos de 3 (milhar): remove os pontos.
 *   "2.500" -> 2500 ; "1.234.567" -> 1234567
 * - Sem vírgula e ponto fora do padrão de milhar: ponto é decimal.
 *   "2.5" -> 2.5 ; "33.33" -> 33.33
 */
export function parseDecimalBR(raw: unknown): number {
  if (raw === null || raw === undefined) return NaN;
  let s = String(raw).trim();
  if (s === "") return NaN;

  s = s.replace(/\s/g, "").replace(/r\$/gi, "");

  if (s.includes(",")) {
    s = s.replace(/\./g, "").replace(",", ".");
  } else if (/^\d{1,3}(\.\d{3})+$/.test(s)) {
    s = s.replace(/\./g, "");
  }

  return Number(s);
}
