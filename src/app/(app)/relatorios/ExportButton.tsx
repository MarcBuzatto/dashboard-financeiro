"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/Button";
import { Select } from "@/components/ui/Field";
import { Modal } from "@/components/ui/Modal";
import { useToast } from "@/components/ui/Toast";
import { exportToXlsx } from "@/lib/export/excel";
import { monthLabel, monthName } from "@/lib/domain/format";
import { currentYearMonth } from "@/lib/domain/datetime";
import { fetchExportRows, type ExportScope } from "./export-actions";

interface ClienteLite {
  id: string;
  nome: string;
}

interface ExportButtonProps {
  /** Lista de clientes para o seletor de escopo (tela de Relatórios). */
  clientes?: ClienteLite[];
  /** Anos disponíveis para o período. */
  anos?: number[];
  /** Escopo fixo num cliente (tela de perfil). */
  scopeClienteId?: string;
  clienteNome?: string;
  initialYear?: number;
  initialMonth?: number;
}

export function ExportButton({
  clientes,
  anos,
  scopeClienteId,
  clienteNome,
  initialYear,
  initialMonth,
}: ExportButtonProps) {
  const { notify } = useToast();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();

  const nowYM = currentYearMonth();
  const anosList = anos && anos.length > 0 ? anos : [nowYM.ano];

  const [clienteId, setClienteId] = useState(scopeClienteId ?? "");
  const [tipo, setTipo] = useState<ExportScope["tipo"]>("mes");
  const [year, setYear] = useState(initialYear ?? anosList[0]);
  const [month, setMonth] = useState(initialMonth ?? nowYM.mes);

  function handleExport() {
    startTransition(async () => {
      try {
        const scope: ExportScope = {
          clienteId: scopeClienteId ?? (clienteId || undefined),
          tipo,
          year,
          month,
        };
        const rows = await fetchExportRows(scope);
        if (rows.length === 0) {
          notify("Nenhuma venda no período selecionado.", "info");
          return;
        }
        const periodoLabel =
          tipo === "mes" ? monthLabel(year, month) : tipo === "ano" ? String(year) : "historico";
        const nome =
          clienteNome ?? clientes?.find((c) => c.id === clienteId)?.nome ?? undefined;
        await exportToXlsx(rows, { clienteNome: nome, periodoLabel });
        notify("Exportação concluída.");
        setOpen(false);
      } catch {
        notify("Falha ao exportar.", "error");
      }
    });
  }

  return (
    <>
      <Button variant="secondary" onClick={() => setOpen(true)}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3" />
        </svg>
        Exportar Excel
      </Button>

      <Modal open={open} onClose={() => setOpen(false)} title="Exportar para Excel" maxWidth="max-w-md">
        <div className="flex flex-col gap-4">
          {!scopeClienteId && clientes && (
            <Select label="Escopo" value={clienteId} onChange={(e) => setClienteId(e.target.value)}>
              <option value="">Todos os clientes</option>
              {clientes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nome}
                </option>
              ))}
            </Select>
          )}

          <Select
            label="Período"
            value={tipo}
            onChange={(e) => setTipo(e.target.value as ExportScope["tipo"])}
          >
            <option value="mes">Mês específico</option>
            <option value="ano">Ano completo</option>
            <option value="tudo">Todo o histórico</option>
          </Select>

          {tipo !== "tudo" && (
            <div className="grid grid-cols-2 gap-3">
              {tipo === "mes" && (
                <Select label="Mês" value={month} onChange={(e) => setMonth(Number(e.target.value))}>
                  {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
                    <option key={m} value={m}>
                      {monthName(m)}
                    </option>
                  ))}
                </Select>
              )}
              <Select label="Ano" value={year} onChange={(e) => setYear(Number(e.target.value))}>
                {anosList.map((a) => (
                  <option key={a} value={a}>
                    {a}
                  </option>
                ))}
              </Select>
            </div>
          )}

          <p className="text-xs text-ink-muted">
            Gera um arquivo .xlsx com as abas Resumo, Vendas, Por Cliente e Pendências.
          </p>

          <div className="flex gap-3">
            <Button variant="secondary" className="flex-1" onClick={() => setOpen(false)} disabled={pending}>
              Cancelar
            </Button>
            <Button className="flex-1" onClick={handleExport} loading={pending}>
              Exportar
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
}
