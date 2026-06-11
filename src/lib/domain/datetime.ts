/**
 * Datas no fuso de negócio. O app é usado no Brasil; calcular "hoje" e o "mês
 * corrente" pelo relógio UTC (servidor) ou do browser causa erros de borda
 * (ex.: à noite no Brasil o UTC já virou o dia/mês). Centralizamos tudo em
 * America/Sao_Paulo para servidor e cliente concordarem.
 */
export const BUSINESS_TZ = "America/Sao_Paulo";

const isoFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: BUSINESS_TZ,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** Data de hoje no fuso de negócio, no formato YYYY-MM-DD. */
export function todayISO(now: Date = new Date()): string {
  return isoFormatter.format(now);
}

/** Ano e mês (1-12) correntes no fuso de negócio. */
export function currentYearMonth(now: Date = new Date()): { ano: number; mes: number } {
  const iso = todayISO(now);
  return { ano: Number(iso.slice(0, 4)), mes: Number(iso.slice(5, 7)) };
}
