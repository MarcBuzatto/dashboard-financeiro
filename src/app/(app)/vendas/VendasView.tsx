"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { Select } from "@/components/ui/Field";
import { Modal, ConfirmDialog } from "@/components/ui/Modal";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { EmptyState } from "@/components/ui/Misc";
import { useToast } from "@/components/ui/Toast";
import { formatCurrency, formatDate, monthLabel } from "@/lib/domain/format";
import { mesDaVenda } from "@/lib/data/metrics";
import { SALE_STATUSES, STATUS_META, type SaleStatus } from "@/lib/domain/status";
import type { VendaComCliente } from "@/lib/domain/types";
import { VendaForm, type ClienteOption } from "./VendaForm";
import { deleteVenda, updateVendaStatus } from "./actions";

interface VendasViewProps {
  vendas: VendaComCliente[];
  clientes: ClienteOption[];
  /** Quando fixo (perfil do cliente), oculta o filtro de cliente e pré-seleciona. */
  fixedClienteId?: string;
  /** Mostra o nome do cliente em cada item (lista global). */
  showCliente?: boolean;
}

export function VendasView({
  vendas,
  clientes,
  fixedClienteId,
  showCliente = true,
}: VendasViewProps) {
  const { notify } = useToast();
  const [pending, startTransition] = useTransition();

  const [fCliente, setFCliente] = useState(fixedClienteId ?? "");
  const [fStatus, setFStatus] = useState<SaleStatus | "">("");
  const [fPeriodo, setFPeriodo] = useState("");
  const [fBusca, setFBusca] = useState("");

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<VendaComCliente | undefined>();
  const [confirmEdit, setConfirmEdit] = useState<VendaComCliente | null>(null);
  const [deleting, setDeleting] = useState<VendaComCliente | null>(null);

  const periodos = useMemo(() => {
    const set = new Map<string, string>();
    for (const v of vendas) {
      const { ano, mes } = mesDaVenda(v);
      const key = `${ano}-${String(mes).padStart(2, "0")}`;
      set.set(key, monthLabel(ano, mes));
    }
    return [...set.entries()].sort((a, b) => b[0].localeCompare(a[0]));
  }, [vendas]);

  const filtered = useMemo(() => {
    const busca = fBusca.trim().toLowerCase();
    return vendas.filter((v) => {
      if (fCliente && v.cliente_id !== fCliente) return false;
      if (fStatus && v.status !== fStatus) return false;
      if (fPeriodo) {
        const { ano, mes } = mesDaVenda(v);
        if (`${ano}-${String(mes).padStart(2, "0")}` !== fPeriodo) return false;
      }
      if (busca) {
        const hay = `${v.descricao_produto} ${(v.palavras_chave ?? []).join(" ")}`.toLowerCase();
        if (!hay.includes(busca)) return false;
      }
      return true;
    });
  }, [vendas, fCliente, fStatus, fPeriodo, fBusca]);

  function openCreate() {
    setEditing(undefined);
    setFormOpen(true);
  }

  function tryEdit(v: VendaComCliente) {
    // Vendas Entregue exigem confirmação para editar (seção 8.4).
    if (v.status === "entregue") setConfirmEdit(v);
    else {
      setEditing(v);
      setFormOpen(true);
    }
  }

  function changeStatus(v: VendaComCliente, status: SaleStatus) {
    startTransition(async () => {
      const r = await updateVendaStatus(v.id, status);
      if (r.ok) notify("Status atualizado.");
      else notify(r.error ?? "Erro.", "error");
    });
  }

  function confirmDelete() {
    if (!deleting) return;
    const v = deleting;
    startTransition(async () => {
      const r = await deleteVenda(v.id);
      if (r.ok) notify("Venda excluída.");
      else notify(r.error ?? "Erro.", "error");
      setDeleting(null);
    });
  }

  return (
    <>
      {/* Filtros */}
      <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {!fixedClienteId && (
          <Select label="Cliente" value={fCliente} onChange={(e) => setFCliente(e.target.value)}>
            <option value="">Todos</option>
            {clientes.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nome}
              </option>
            ))}
          </Select>
        )}
        <Select label="Status" value={fStatus} onChange={(e) => setFStatus(e.target.value as SaleStatus | "")}>
          <option value="">Todos</option>
          {SALE_STATUSES.map((s) => (
            <option key={s} value={s}>
              {STATUS_META[s].label}
            </option>
          ))}
        </Select>
        <Select label="Período" value={fPeriodo} onChange={(e) => setFPeriodo(e.target.value)}>
          <option value="">Todos</option>
          {periodos.map(([key, label]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </Select>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="busca-venda" className="text-sm font-medium text-ink">
            Palavra-chave
          </label>
          <input
            id="busca-venda"
            type="search"
            value={fBusca}
            onChange={(e) => setFBusca(e.target.value)}
            placeholder="Produto ou tag…"
            className="min-h-touch rounded-lg border border-slate-300 bg-white px-3 text-base focus:outline-none focus:ring-2 focus:ring-primary"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="Nenhuma venda encontrada"
          description="Ajuste os filtros ou registre uma nova venda."
          action={<Button onClick={openCreate}>Nova venda</Button>}
        />
      ) : (
        <ul className="flex flex-col gap-3">
          {filtered.map((v) => (
            <li
              key={v.id}
              className="flex flex-col gap-2 rounded-xl border border-slate-200 bg-surface p-4 shadow-sm"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate font-semibold text-ink">{v.descricao_produto}</p>
                  {showCliente && (
                    <Link
                      href={`/clientes/${v.cliente_id}`}
                      className="text-sm text-primary hover:underline"
                    >
                      {v.cliente?.nome ?? "—"}
                    </Link>
                  )}
                  <p className="text-xs text-ink-muted">{formatDate(v.data_pedido)}</p>
                </div>
                <div className="text-right">
                  <p className={`font-bold ${v.lucro >= 0 ? "text-success" : "text-danger"}`}>
                    {formatCurrency(v.lucro)}
                  </p>
                  <p className="text-xs text-ink-muted">{formatCurrency(v.valor_cobrado)}</p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge status={v.status} />
                <select
                  aria-label="Alterar status"
                  value={v.status}
                  disabled={pending}
                  onChange={(e) => changeStatus(v, e.target.value as SaleStatus)}
                  className="ml-auto rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  {SALE_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {STATUS_META[s].label}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => tryEdit(v)}
                  className="rounded-lg border border-slate-300 px-2 py-1 text-xs font-medium hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  Editar
                </button>
                <button
                  type="button"
                  onClick={() => setDeleting(v)}
                  className="rounded-lg px-2 py-1 text-xs font-medium text-danger hover:bg-red-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger"
                >
                  Excluir
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <button
        type="button"
        onClick={openCreate}
        aria-label="Nova venda"
        className="fixed bottom-24 right-5 z-30 flex h-14 w-14 items-center justify-center rounded-full bg-primary text-white shadow-lg transition-transform hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 sm:bottom-8"
      >
        <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
          <path d="M12 5v14M5 12h14" />
        </svg>
      </button>

      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? "Editar venda" : "Nova venda"}
        maxWidth="max-w-xl"
      >
        <VendaForm
          clientes={clientes}
          venda={editing}
          clienteIdInicial={fixedClienteId}
          onDone={() => setFormOpen(false)}
        />
      </Modal>

      <ConfirmDialog
        open={!!confirmEdit}
        title="Editar venda entregue"
        message="Esta venda está marcada como Entregue (concluída). Deseja realmente editá-la?"
        confirmLabel="Editar mesmo assim"
        onConfirm={() => {
          setEditing(confirmEdit ?? undefined);
          setConfirmEdit(null);
          setFormOpen(true);
        }}
        onCancel={() => setConfirmEdit(null)}
      />

      <ConfirmDialog
        open={!!deleting}
        title="Excluir venda"
        message={`Excluir a venda "${deleting?.descricao_produto}"? Esta ação não pode ser desfeita.`}
        confirmLabel="Excluir"
        danger
        loading={pending}
        onConfirm={confirmDelete}
        onCancel={() => setDeleting(null)}
      />
    </>
  );
}
