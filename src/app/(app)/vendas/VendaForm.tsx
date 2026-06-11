"use client";

import { useMemo, useState, useTransition } from "react";
import { Button } from "@/components/ui/Button";
import { Input, Select, Textarea } from "@/components/ui/Field";
import { useToast } from "@/components/ui/Toast";
import { computeSaleAmounts } from "@/lib/domain/calc";
import { parseDecimalBR } from "@/lib/domain/number";
import { todayISO } from "@/lib/domain/datetime";
import { formatCurrency } from "@/lib/domain/format";
import { validateVenda, type FieldErrors } from "@/lib/domain/validation";
import { SALE_STATUSES, STATUS_META } from "@/lib/domain/status";
import type { Venda, VendaInput } from "@/lib/domain/types";
import { createVenda, updateVenda, type ActionResult } from "./actions";

export interface ClienteOption {
  id: string;
  nome: string;
  percentual_custo: number;
  percentual_cobranca: number;
}

interface VendaFormProps {
  clientes: ClienteOption[];
  venda?: Venda;
  /** Pré-seleciona o cliente (ex.: criando venda a partir do perfil). */
  clienteIdInicial?: string;
  onDone: () => void;
}

function hoje(): string {
  return todayISO();
}

function SectionTitle({ step, children }: { step: number; children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-2 pt-2">
      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-xs font-bold text-white">
        {step}
      </span>
      <h3 className="text-sm font-semibold text-ink">{children}</h3>
    </div>
  );
}

export function VendaForm({ clientes, venda, clienteIdInicial, onDone }: VendaFormProps) {
  const { notify } = useToast();
  const [pending, startTransition] = useTransition();
  const [errors, setErrors] = useState<FieldErrors<VendaInput>>({});

  const [clienteId, setClienteId] = useState(venda?.cliente_id ?? clienteIdInicial ?? "");
  const [valor, setValor] = useState(venda ? String(venda.valor_original_ml) : "");

  const cliente = useMemo(
    () => clientes.find((c) => c.id === clienteId),
    [clientes, clienteId]
  );

  const valorNum = parseDecimalBR(valor);
  const amounts = useMemo(() => {
    if (!cliente || Number.isNaN(valorNum) || valorNum <= 0) return null;
    // Editando o MESMO cliente: preserva os percentuais snapshot da venda.
    // Trocando de cliente (ou criando): usa os percentuais do cliente atual.
    if (venda && clienteId === venda.cliente_id) {
      const pctCusto =
        venda.percentual_custo_snapshot ?? (venda.valor_custo / venda.valor_original_ml) * 100;
      const pctCobranca =
        venda.percentual_cobranca_snapshot ??
        (venda.valor_cobrado / venda.valor_original_ml) * 100;
      return computeSaleAmounts(valorNum, pctCusto, pctCobranca);
    }
    return computeSaleAmounts(valorNum, cliente.percentual_custo, cliente.percentual_cobranca);
  }, [cliente, valorNum, venda, clienteId]);

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const input: Partial<VendaInput> = {
      cliente_id: clienteId,
      descricao_produto: String(formData.get("descricao_produto") ?? "").trim(),
      valor_original_ml: valorNum,
      data_pedido: String(formData.get("data_pedido") ?? ""),
    };
    const validationErrors = validateVenda(input);
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) return;

    startTransition(async () => {
      const result: ActionResult = venda
        ? await updateVenda(venda.id, formData)
        : await createVenda(formData);
      if (result.ok) {
        notify(venda ? "Venda atualizada." : "Venda registrada.");
        onDone();
      } else {
        notify(result.error ?? "Erro ao salvar.", "error");
      }
    });
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      {/* Passo 1 — Cliente */}
      <SectionTitle step={1}>Cliente</SectionTitle>
      <input type="hidden" name="cliente_id" value={clienteId} />
      <Select
        label="Cliente"
        required
        value={clienteId}
        onChange={(e) => setClienteId(e.target.value)}
        error={errors.cliente_id}
      >
        <option value="" disabled>
          Selecione um cliente…
        </option>
        {clientes.map((c) => (
          <option key={c.id} value={c.id}>
            {c.nome}
          </option>
        ))}
      </Select>
      {cliente && (
        <p className="-mt-2 text-xs text-ink-muted">
          Custo {cliente.percentual_custo}% · Cobrança {cliente.percentual_cobranca}%
        </p>
      )}

      {/* Passo 2 — Produto */}
      <SectionTitle step={2}>Produto</SectionTitle>
      <Input
        name="descricao_produto"
        label="Descrição do produto"
        required
        defaultValue={venda?.descricao_produto}
        error={errors.descricao_produto}
        placeholder="Ex.: Fone de ouvido bluetooth"
      />
      <Input
        name="link_ml"
        label="Link do Mercado Livre"
        type="url"
        defaultValue={venda?.link_ml ?? ""}
        placeholder="https://produto.mercadolivre.com.br/…"
      />
      <Textarea
        name="endereco_entrega"
        label="Endereço de entrega"
        defaultValue={venda?.endereco_entrega ?? ""}
        placeholder="Endereço informado pelo cliente"
      />

      {/* Passo 3 — Valores */}
      <SectionTitle step={3}>Valores</SectionTitle>
      <Input
        name="valor_original_ml"
        label="Valor original no ML"
        required
        inputMode="decimal"
        value={valor}
        onChange={(e) => setValor(e.target.value)}
        error={errors.valor_original_ml}
        placeholder="0,00"
      />
      {amounts && (
        <div className="grid grid-cols-3 gap-2 rounded-lg bg-primary/5 p-3 text-center text-sm">
          <div>
            <p className="text-xs text-ink-muted">Custo</p>
            <p className="font-semibold text-ink">{formatCurrency(amounts.valorCusto)}</p>
          </div>
          <div>
            <p className="text-xs text-ink-muted">Você cobra</p>
            <p className="font-semibold text-ink">{formatCurrency(amounts.valorCobrado)}</p>
          </div>
          <div>
            <p className="text-xs text-ink-muted">Lucro</p>
            <p className={`font-semibold ${amounts.lucro >= 0 ? "text-success" : "text-danger"}`}>
              {formatCurrency(amounts.lucro)}
            </p>
          </div>
        </div>
      )}

      {/* Passo 4 — Detalhes */}
      <SectionTitle step={4}>Detalhes</SectionTitle>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Input
          name="data_pedido"
          label="Data do pedido"
          type="date"
          required
          max={hoje()}
          defaultValue={venda?.data_pedido ?? hoje()}
          error={errors.data_pedido}
        />
        <Select name="status" label="Status" defaultValue={venda?.status ?? "pedido_feito"}>
          {SALE_STATUSES.map((s) => (
            <option key={s} value={s}>
              {STATUS_META[s].label}
            </option>
          ))}
        </Select>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Input
          name="data_pagamento_cliente"
          label="Pagamento do cliente"
          type="date"
          defaultValue={venda?.data_pagamento_cliente ?? ""}
        />
        <Input
          name="data_repasse_fornecedor"
          label="Repasse ao fornecedor"
          type="date"
          defaultValue={venda?.data_repasse_fornecedor ?? ""}
        />
      </div>
      <Input
        name="palavras_chave"
        label="Palavras-chave"
        hint="Separe por vírgula"
        defaultValue={venda?.palavras_chave?.join(", ") ?? ""}
        placeholder="eletrônico, presente, urgente"
      />
      <Textarea name="notas" label="Notas" defaultValue={venda?.notas ?? ""} />

      <div className="flex gap-3 pt-1">
        <Button type="button" variant="secondary" className="flex-1" onClick={onDone} disabled={pending}>
          Cancelar
        </Button>
        <Button type="submit" className="flex-1" loading={pending}>
          Salvar
        </Button>
      </div>
    </form>
  );
}
