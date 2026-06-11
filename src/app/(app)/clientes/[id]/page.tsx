import { notFound } from "next/navigation";
import Link from "next/link";
import { PageHeader, Card } from "@/components/ui/Misc";
import { getClienteById } from "@/lib/data/clientes";
import { getVendas } from "@/lib/data/vendas";
import { resumoFinanceiroCliente } from "@/lib/data/metrics";
import { formatCurrency, formatPercent } from "@/lib/domain/format";
import { ClienteProfile } from "./ClienteProfile";

export const dynamic = "force-dynamic";

export default async function ClientePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const cliente = await getClienteById(id);
  if (!cliente) notFound();

  const vendas = await getVendas({ clienteId: id });
  const resumo = resumoFinanceiroCliente(vendas);

  return (
    <>
      <Link href="/clientes" className="mb-2 inline-flex text-sm text-primary hover:underline">
        ← Voltar
      </Link>
      <PageHeader
        title={cliente.nome}
        subtitle={`Custo ${formatPercent(cliente.percentual_custo)} · Cobrança ${formatPercent(
          cliente.percentual_cobranca
        )}`}
      />

      <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Card>
          <p className="text-xs text-ink-muted">Total faturado</p>
          <p className="mt-1 text-lg font-bold text-ink">{formatCurrency(resumo.faturamento)}</p>
        </Card>
        <Card>
          <p className="text-xs text-ink-muted">Total lucrado</p>
          <p className="mt-1 text-lg font-bold text-success">{formatCurrency(resumo.lucro)}</p>
        </Card>
        <Card>
          <p className="text-xs text-ink-muted">Pendente de receber</p>
          <p className="mt-1 text-lg font-bold text-warning">{formatCurrency(resumo.pendenteReceber)}</p>
        </Card>
        <Card>
          <p className="text-xs text-ink-muted">Vendas</p>
          <p className="mt-1 text-lg font-bold text-ink">{resumo.quantidade}</p>
        </Card>
      </div>

      <ClienteProfile cliente={cliente} vendas={vendas} />
    </>
  );
}
