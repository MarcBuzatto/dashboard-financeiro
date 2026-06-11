import Link from "next/link";
import { PageHeader, Card, EmptyState } from "@/components/ui/Misc";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { getVendas } from "@/lib/data/vendas";
import {
  metricasMes,
  rankingClientes,
  pendenciasFinanceiras,
} from "@/lib/data/metrics";
import { formatCurrency, formatDate, monthLabel } from "@/lib/domain/format";

export const dynamic = "force-dynamic";

function nowYearMonth(): { ano: number; mes: number } {
  const d = new Date();
  return { ano: d.getFullYear(), mes: d.getMonth() + 1 };
}

function MetricCard({
  label,
  value,
  tone = "ink",
}: {
  label: string;
  value: string;
  tone?: "ink" | "success" | "warning";
}) {
  const toneClass =
    tone === "success" ? "text-success" : tone === "warning" ? "text-warning" : "text-ink";
  return (
    <Card>
      <p className="text-xs text-ink-muted">{label}</p>
      <p className={`mt-1 text-xl font-bold ${toneClass}`}>{value}</p>
    </Card>
  );
}

export default async function DashboardPage() {
  const { ano, mes } = nowYearMonth();
  const vendas = await getVendas();

  const m = metricasMes(vendas, ano, mes);
  const ranking = rankingClientes(vendas, ano, mes);
  const maxLucro = ranking.reduce((max, r) => Math.max(max, r.lucro), 0);
  const pendencias = pendenciasFinanceiras(vendas);
  const ultimas = vendas.slice(0, 5);

  return (
    <>
      <PageHeader title="Dashboard" subtitle={monthLabel(ano, mes)} />

      {/* 5.1 Cards de métricas do mês */}
      <section className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <MetricCard label="Faturamento do mês" value={formatCurrency(m.faturamento)} />
        <MetricCard label="Lucro do mês" value={formatCurrency(m.lucro)} tone="success" />
        <MetricCard label="Vendas em aberto" value={String(m.vendasEmAberto)} />
        <MetricCard
          label="A receber (não pago)"
          value={formatCurrency(m.totalRecebidoPendente)}
          tone="warning"
        />
      </section>

      {/* 5.2 Ranking de clientes */}
      <section className="mb-6">
        <h2 className="mb-3 text-lg font-bold text-ink">Ranking de clientes do mês</h2>
        {ranking.length === 0 ? (
          <EmptyState title="Sem vendas neste mês" description="O ranking aparece quando houver vendas." />
        ) : (
          <ul className="flex flex-col gap-2">
            {ranking.map((r, i) => (
              <li
                key={r.clienteId}
                className="rounded-xl border border-slate-200 bg-surface p-3 shadow-sm"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-bold text-primary">
                      {i + 1}º
                    </span>
                    <Link
                      href={`/clientes/${r.clienteId}`}
                      className="truncate font-medium text-ink hover:text-primary hover:underline"
                    >
                      {r.nome}
                    </Link>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-success">{formatCurrency(r.lucro)}</p>
                    <p className="text-xs text-ink-muted">
                      {r.quantidade} venda{r.quantidade !== 1 ? "s" : ""}
                    </p>
                  </div>
                </div>
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-primary"
                    style={{ width: `${maxLucro > 0 ? (r.lucro / maxLucro) * 100 : 0}%` }}
                  />
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* 5.4 Pendências financeiras */}
      {(pendencias.naoPagaram.length > 0 || pendencias.naoRepassadas.length > 0) && (
        <section className="mb-6 rounded-xl border border-amber-200 bg-amber-50 p-4">
          <h2 className="mb-3 text-lg font-bold text-ink">Pendências financeiras</h2>
          {pendencias.naoPagaram.length > 0 && (
            <div className="mb-3">
              <p className="mb-1 text-sm font-semibold text-warning">Clientes que ainda não pagaram</p>
              <ul className="space-y-1 text-sm">
                {pendencias.naoPagaram.map(({ venda, valor }) => (
                  <li key={venda.id} className="flex justify-between gap-2">
                    <span className="truncate">
                      {venda.cliente?.nome ?? "—"} — {venda.descricao_produto}
                    </span>
                    <span className="font-medium">{formatCurrency(valor)}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {pendencias.naoRepassadas.length > 0 && (
            <div>
              <p className="mb-1 text-sm font-semibold text-warning">
                Pagas pelo cliente, aguardando repasse ao fornecedor
              </p>
              <ul className="space-y-1 text-sm">
                {pendencias.naoRepassadas.map((v) => (
                  <li key={v.id} className="flex justify-between gap-2">
                    <span className="truncate">
                      {v.cliente?.nome ?? "—"} — {v.descricao_produto}
                    </span>
                    <span className="font-medium">{formatCurrency(v.valor_custo)}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}

      {/* 5.3 Últimas vendas */}
      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-bold text-ink">Últimas vendas</h2>
          <Link href="/vendas" className="text-sm font-medium text-primary hover:underline">
            Ver todas
          </Link>
        </div>
        {ultimas.length === 0 ? (
          <EmptyState title="Nenhuma venda registrada" />
        ) : (
          <ul className="flex flex-col gap-2">
            {ultimas.map((v) => (
              <li
                key={v.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-surface p-3 shadow-sm"
              >
                <div className="min-w-0">
                  <p className="truncate font-medium text-ink">{v.descricao_produto}</p>
                  <p className="text-xs text-ink-muted">
                    {v.cliente?.nome ?? "—"} · {formatDate(v.data_pedido)}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-3">
                  <StatusBadge status={v.status} />
                  <span className={`font-bold ${v.lucro >= 0 ? "text-success" : "text-danger"}`}>
                    {formatCurrency(v.lucro)}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
