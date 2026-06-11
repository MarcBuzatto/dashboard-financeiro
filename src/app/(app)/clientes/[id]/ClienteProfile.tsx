"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { ExportButton } from "@/app/(app)/relatorios/ExportButton";
import { ClienteForm } from "../ClienteForm";
import { VendasView } from "@/app/(app)/vendas/VendasView";
import type { Cliente, VendaComCliente } from "@/lib/domain/types";
import type { ClienteOption } from "@/app/(app)/vendas/VendaForm";

export function ClienteProfile({
  cliente,
  vendas,
}: {
  cliente: Cliente;
  vendas: VendaComCliente[];
}) {
  const [editOpen, setEditOpen] = useState(false);

  const option: ClienteOption = {
    id: cliente.id,
    nome: cliente.nome,
    percentual_custo: cliente.percentual_custo,
    percentual_cobranca: cliente.percentual_cobranca,
  };

  return (
    <>
      <div className="mb-4 flex flex-wrap gap-2">
        <Button variant="secondary" onClick={() => setEditOpen(true)}>
          Editar dados
        </Button>
        <ExportButton scopeClienteId={cliente.id} clienteNome={cliente.nome} />
      </div>

      {(cliente.telefone || cliente.chave_pix || cliente.notas) && (
        <div className="mb-5 space-y-1 rounded-xl border border-slate-200 bg-surface p-4 text-sm">
          {cliente.telefone && (
            <p>
              <span className="text-ink-muted">Telefone:</span> {cliente.telefone}
            </p>
          )}
          {cliente.chave_pix && (
            <p>
              <span className="text-ink-muted">Chave Pix:</span> {cliente.chave_pix}
            </p>
          )}
          {cliente.notas && (
            <p>
              <span className="text-ink-muted">Notas:</span> {cliente.notas}
            </p>
          )}
        </div>
      )}

      <h2 className="mb-3 text-lg font-bold text-ink">Histórico de vendas</h2>
      <VendasView
        vendas={vendas}
        clientes={[option]}
        fixedClienteId={cliente.id}
        showCliente={false}
      />

      <Modal open={editOpen} onClose={() => setEditOpen(false)} title="Editar cliente">
        <ClienteForm cliente={cliente} onDone={() => setEditOpen(false)} />
      </Modal>
    </>
  );
}
