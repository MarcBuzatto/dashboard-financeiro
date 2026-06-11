import { PageHeader } from "@/components/ui/Misc";
import { getClientes } from "@/lib/data/clientes";
import { getVendas } from "@/lib/data/vendas";
import { VendasView } from "./VendasView";
import type { ClienteOption } from "./VendaForm";

export const dynamic = "force-dynamic";

export default async function VendasPage() {
  const [vendas, clientes] = await Promise.all([getVendas(), getClientes()]);
  const options: ClienteOption[] = clientes.map((c) => ({
    id: c.id,
    nome: c.nome,
    percentual_custo: c.percentual_custo,
    percentual_cobranca: c.percentual_cobranca,
  }));

  return (
    <>
      <PageHeader title="Vendas" subtitle={`${vendas.length} no total`} />
      <VendasView vendas={vendas} clientes={options} />
    </>
  );
}
