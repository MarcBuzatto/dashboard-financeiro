"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Field";
import { Modal, ConfirmDialog } from "@/components/ui/Modal";
import { EmptyState } from "@/components/ui/Misc";
import { useToast } from "@/components/ui/Toast";
import { formatPercent } from "@/lib/domain/format";
import type { Cliente } from "@/lib/domain/types";
import { ClienteForm } from "./ClienteForm";
import { setClienteAtivo } from "./actions";

function margem(c: Cliente): number {
  return c.percentual_cobranca - c.percentual_custo;
}

function MargemBadge({ cliente }: { cliente: Cliente }) {
  const m = margem(cliente);
  const positive = m >= 0;
  return (
    <span
      className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold ${
        positive ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"
      }`}
      title="Margem de lucro configurada (cobrança − custo)"
    >
      {positive ? "+" : ""}
      {formatPercent(m)} lucro
    </span>
  );
}

export function ClientesView({ clientes }: { clientes: Cliente[] }) {
  const { notify } = useToast();
  const [search, setSearch] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Cliente | undefined>(undefined);
  const [deactivating, setDeactivating] = useState<Cliente | null>(null);
  const [pending, startTransition] = useTransition();

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return clientes;
    return clientes.filter((c) => c.nome.toLowerCase().includes(q));
  }, [clientes, search]);

  function openCreate() {
    setEditing(undefined);
    setFormOpen(true);
  }

  function openEdit(cliente: Cliente) {
    setEditing(cliente);
    setFormOpen(true);
  }

  function confirmDeactivate() {
    if (!deactivating) return;
    const cliente = deactivating;
    startTransition(async () => {
      const result = await setClienteAtivo(cliente.id, false);
      if (result.ok) notify("Cliente desativado.");
      else notify(result.error ?? "Erro.", "error");
      setDeactivating(null);
    });
  }

  return (
    <>
      <div className="mb-4">
        <Input
          label="Buscar cliente"
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Digite o nome…"
        />
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title={search ? "Nenhum cliente encontrado" : "Nenhum cliente cadastrado"}
          description={search ? "Tente outro termo de busca." : "Cadastre seu primeiro cliente."}
          action={!search && <Button onClick={openCreate}>Adicionar cliente</Button>}
        />
      ) : (
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {filtered.map((cliente) => (
            <li
              key={cliente.id}
              className="flex flex-col gap-2 rounded-xl border border-slate-200 bg-surface p-4 shadow-sm"
            >
              <div className="flex items-start justify-between gap-2">
                <Link
                  href={`/clientes/${cliente.id}`}
                  className="font-semibold text-ink hover:text-primary hover:underline"
                >
                  {cliente.nome}
                </Link>
                <MargemBadge cliente={cliente} />
              </div>
              <div className="space-y-0.5 text-sm text-ink-muted">
                {cliente.telefone && <p>📞 {cliente.telefone}</p>}
                {cliente.chave_pix && <p className="truncate">🔑 {cliente.chave_pix}</p>}
              </div>
              <div className="mt-1 flex gap-2">
                <Button
                  variant="secondary"
                  className="h-9 min-h-0 flex-1 px-2 text-sm"
                  onClick={() => openEdit(cliente)}
                >
                  Editar
                </Button>
                <Button
                  variant="ghost"
                  className="h-9 min-h-0 px-3 text-sm text-danger"
                  onClick={() => setDeactivating(cliente)}
                >
                  Desativar
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {/* Botão de ação flutuante (+) */}
      <button
        type="button"
        onClick={openCreate}
        aria-label="Adicionar cliente"
        className="fixed bottom-24 right-5 z-30 flex h-14 w-14 items-center justify-center rounded-full bg-primary text-white shadow-lg transition-transform hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 sm:bottom-8"
      >
        <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
          <path d="M12 5v14M5 12h14" />
        </svg>
      </button>

      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? "Editar cliente" : "Novo cliente"}
      >
        <ClienteForm cliente={editing} onDone={() => setFormOpen(false)} />
      </Modal>

      <ConfirmDialog
        open={!!deactivating}
        title="Desativar cliente"
        message={`Desativar "${deactivating?.nome}"? Ele deixará de aparecer na lista, mas o histórico de vendas é preservado.`}
        confirmLabel="Desativar"
        danger
        loading={pending}
        onConfirm={confirmDeactivate}
        onCancel={() => setDeactivating(null)}
      />
    </>
  );
}
