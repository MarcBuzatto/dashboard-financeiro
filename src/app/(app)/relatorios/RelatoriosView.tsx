"use client";

import { useMemo, useState } from "react";
import { Card } from "@/components/ui/Misc";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { Select } from "@/components/ui/Field";
import { formatCurrency, formatDate, formatPercent, monthName } from "@/lib/domain/format";
import {
  resumoFinanceiro,
  agruparPorCliente,
  agruparPorStatus,
  resumoAnual,
  mesDaVenda,
} from "@/lib/data/metrics";
import { currentYearMonth } from "@/lib/domain/datetime";
import type { VendaComCliente } from "@/lib/domain/types";
import { LucroChart } from "./LucroChart";

type Aba = "mensal" | "anual";

function StatCard({ label, value, tone }: { label: string; value: string; tone?: string }) {
  return (
    <Card>
      <p className="text-xs text-ink-muted">{label}</p>
      <p className={`mt-1 text-lg font-bold ${tone ?? "text-ink"}`}>{value}</p>
    </Card>
  );
}

export function RelatoriosView({
  vendas,
  anos,
}: {
  vendas: VendaComCliente[];
  anos: number[];
}) {
  const nowYM = currentYearMonth();
  const [aba, setAba] = useState<Aba>("mensal");
  const [year, setYear] = useState(anos[0] ?? nowYM.ano);
  const [month, setMonth] = useState(nowYM.mes);

  const vendasDoMes = useMemo(
    () =>
      vendas.filter((v) => {
        const ref = mesDaVenda(v);
        return ref.ano === year && ref.mes === month;
      }),
    [vendas, year, month]
  );

  const vendasDoAno = useMemo(
    () => vendas.filter((v) => mesDaVenda(v).ano === year),
    [vendas, year]
  );

  const resumo = useMemo(() => resumoFinanceiro(vendasDoMes), [vendasDoMes]);
  const porCliente = useMemo(() => agruparPorCliente(vendasDoMes), [vendasDoMes]);
  const porStatus = useMemo(() => agruparPorStatus(vendasDoMes), [vendasDoMes]);
  const anual = useMemo(() => resumoAnual(vendasDoAno, year), [vendasDoAno, year]);
  const totalAno = useMemo(() => resumoFinanceiro(vendasDoAno), [vendasDoAno]);

  return (
    <>
      <div
        role="tablist"
        aria-label="Tipo de relatório"
        className="mb-4 inline-flex rounded-lg border border-slate-200 bg-surface p-1"
      >
        {(["mensal", "anual"] as const).map((a) => (
          <button
            key={a}
            type="button"
            role="tab"
            aria-selected={aba === a}
            onClick={() => setAba(a)}
            className={`min-h-touch rounded-md px-4 text-sm font-medium capitalize focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
              aba === a ? "bg-primary text-white" : "text-ink-muted"
            }`}
          >
            {a}
          </button>
        ))}
      </div>

      {/* Seletores de período */}
      <div className="mb-5 grid grid-cols-2 gap-3 sm:max-w-sm">
        {aba === "mensal" && (
          <Select label="Mês" value={month} onChange={(e) => setMonth(Number(e.target.value))}>
            {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
              <option key={m} value={m}>
                {monthName(m)}
              </option>
            ))}
          </Select>
        )}
        <Select label="Ano" value={year} onChange={(e) => setYear(Number(e.target.value))}>
          {anos.map((a) => (
            <option key={a} value={a}>
              {a}
            </option>
          ))}
        </Select>
      </div>

      {aba === "mensal" ? (
        <div className="flex flex-col gap-6">
          {/* Resumo geral */}
          <section>
            <h2 className="mb-3 text-base font-bold text-ink">Resumo geral</h2>
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
              <StatCard label="Faturamento" value={formatCurrency(resumo.faturamento)} />
              <StatCard label="Custo" value={formatCurrency(resumo.custo)} />
              <StatCard label="Lucro" value={formatCurrency(resumo.lucro)} tone="text-success" />
              <StatCard label="Vendas" value={String(resumo.quantidade)} />
              <StatCard label="Ticket médio (lucro)" value={formatCurrency(resumo.ticketMedioLucro)} />
            </div>
          </section>

          {/* Por cliente */}
          <section>
            <h2 className="mb-3 text-base font-bold text-ink">Por cliente</h2>
            {porCliente.length === 0 ? (
              <p className="text-sm text-ink-muted">Sem vendas no período.</p>
            ) : (
              <div className="overflow-x-auto rounded-xl border border-slate-200">
                <table className="w-full text-sm">
                  <thead className="bg-slate-50 text-left text-xs text-ink-muted">
                    <tr>
                      <th className="px-3 py-2">Cliente</th>
                      <th className="px-3 py-2 text-right">Qtd</th>
                      <th className="px-3 py-2 text-right">Faturamento</th>
                      <th className="px-3 py-2 text-right">Custo</th>
                      <th className="px-3 py-2 text-right">Lucro</th>
                      <th className="px-3 py-2 text-right">% Lucro</th>
                    </tr>
                  </thead>
                  <tbody>
                    {porCliente.map((c) => (
                      <tr key={c.clienteId} className="border-t border-slate-100">
                        <td className="px-3 py-2 font-medium text-ink">{c.nome}</td>
                        <td className="px-3 py-2 text-right">{c.quantidade}</td>
                        <td className="px-3 py-2 text-right">{formatCurrency(c.faturamento)}</td>
                        <td className="px-3 py-2 text-right">{formatCurrency(c.custo)}</td>
                        <td className="px-3 py-2 text-right text-success">{formatCurrency(c.lucro)}</td>
                        <td className="px-3 py-2 text-right">{formatPercent(c.margem)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* Por status */}
          <section>
            <h2 className="mb-3 text-base font-bold text-ink">Por status</h2>
            {porStatus.length === 0 ? (
              <p className="text-sm text-ink-muted">Sem vendas no período.</p>
            ) : (
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {porStatus.map((s) => (
                  <Card key={s.status}>
                    <div className="flex items-center justify-between">
                      <StatusBadge status={s.status} />
                      <span className="text-sm font-bold text-ink">{s.quantidade}</span>
                    </div>
                    <p className="mt-2 text-sm text-ink-muted">{formatCurrency(s.valor)}</p>
                  </Card>
                ))}
              </div>
            )}
          </section>

          {/* Detalhamento */}
          <section>
            <h2 className="mb-3 text-base font-bold text-ink">Detalhamento</h2>
            {vendasDoMes.length === 0 ? (
              <p className="text-sm text-ink-muted">Sem vendas no período.</p>
            ) : (
              <ul className="flex flex-col gap-2">
                {vendasDoMes.map((v) => (
                  <li
                    key={v.id}
                    className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-surface p-3 text-sm shadow-sm"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-medium text-ink">{v.descricao_produto}</p>
                      <p className="text-xs text-ink-muted">
                        {v.cliente?.nome ?? "—"} · {formatDate(v.data_pedido)}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-3">
                      <StatusBadge status={v.status} />
                      <span className={v.lucro >= 0 ? "font-bold text-success" : "font-bold text-danger"}>
                        {formatCurrency(v.lucro)}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      ) : (
        <div className="flex flex-col gap-6">
          {/* Totais anuais */}
          <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatCard label="Faturamento do ano" value={formatCurrency(totalAno.faturamento)} />
            <StatCard label="Custo do ano" value={formatCurrency(totalAno.custo)} />
            <StatCard label="Lucro do ano" value={formatCurrency(totalAno.lucro)} tone="text-success" />
            <StatCard label="Vendas no ano" value={String(totalAno.quantidade)} />
          </section>

          {/* Gráfico de barras mensal */}
          <section>
            <h2 className="mb-3 text-base font-bold text-ink">Lucro por mês</h2>
            <Card>
              <LucroChart data={anual} />
            </Card>
          </section>

          {/* Tabela resumo anual */}
          <section>
            <h2 className="mb-3 text-base font-bold text-ink">Resumo mensal</h2>
            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-left text-xs text-ink-muted">
                  <tr>
                    <th className="px-3 py-2">Mês</th>
                    <th className="px-3 py-2 text-right">Faturamento</th>
                    <th className="px-3 py-2 text-right">Custo</th>
                    <th className="px-3 py-2 text-right">Lucro</th>
                    <th className="px-3 py-2 text-right">Vendas</th>
                  </tr>
                </thead>
                <tbody>
                  {anual.map((m) => (
                    <tr key={m.mes} className="border-t border-slate-100">
                      <td className="px-3 py-2 font-medium text-ink">{monthName(m.mes)}</td>
                      <td className="px-3 py-2 text-right">{formatCurrency(m.faturamento)}</td>
                      <td className="px-3 py-2 text-right">{formatCurrency(m.custo)}</td>
                      <td className="px-3 py-2 text-right text-success">{formatCurrency(m.lucro)}</td>
                      <td className="px-3 py-2 text-right">{m.quantidade}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}
    </>
  );
}
