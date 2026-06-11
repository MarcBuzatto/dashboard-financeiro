import { PageHeader } from "@/components/ui/Misc";
import { getVendas, getAnosComVendas } from "@/lib/data/vendas";
import { getClientes } from "@/lib/data/clientes";
import { RelatoriosView } from "./RelatoriosView";
import { ExportButton } from "./ExportButton";

export const dynamic = "force-dynamic";

export default async function RelatoriosPage() {
  const [vendas, anos, clientes] = await Promise.all([
    getVendas(),
    getAnosComVendas(),
    getClientes({ includeInactive: true }),
  ]);

  return (
    <>
      <PageHeader
        title="Relatórios"
        subtitle="Financeiro mensal e anual"
        action={
          <ExportButton
            clientes={clientes.map((c) => ({ id: c.id, nome: c.nome }))}
            anos={anos}
          />
        }
      />
      <RelatoriosView vendas={vendas} anos={anos} />
    </>
  );
}
