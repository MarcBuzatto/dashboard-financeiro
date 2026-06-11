import { PageHeader } from "@/components/ui/Misc";
import { getClientes } from "@/lib/data/clientes";
import { ClientesView } from "./ClientesView";

export const dynamic = "force-dynamic";

export default async function ClientesPage() {
  const clientes = await getClientes();

  return (
    <>
      <PageHeader title="Clientes" subtitle={`${clientes.length} ativo(s)`} />
      <ClientesView clientes={clientes} />
    </>
  );
}
