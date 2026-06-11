"use client";

import { useMemo, useState, useTransition } from "react";
import { Button } from "@/components/ui/Button";
import { Input, Textarea } from "@/components/ui/Field";
import { useToast } from "@/components/ui/Toast";
import { computeSaleAmounts } from "@/lib/domain/calc";
import { parseDecimalBR } from "@/lib/domain/number";
import { formatCurrency } from "@/lib/domain/format";
import {
  validateCliente,
  cobrancaMenorQueCustoAlerta,
  type FieldErrors,
} from "@/lib/domain/validation";
import type { Cliente, ClienteInput } from "@/lib/domain/types";
import { createCliente, updateCliente, type ActionResult } from "./actions";

const PREVIEW_BASE = 500;

interface ClienteFormProps {
  cliente?: Cliente;
  onDone: () => void;
}

export function ClienteForm({ cliente, onDone }: ClienteFormProps) {
  const { notify } = useToast();
  const [pending, startTransition] = useTransition();
  const [errors, setErrors] = useState<FieldErrors<ClienteInput>>({});

  const [custo, setCusto] = useState(cliente ? String(cliente.percentual_custo) : "");
  const [cobranca, setCobranca] = useState(
    cliente ? String(cliente.percentual_cobranca) : ""
  );

  const custoNum = parseDecimalBR(custo);
  const cobrancaNum = parseDecimalBR(cobranca);

  const preview = useMemo(() => {
    if (Number.isNaN(custoNum) || Number.isNaN(cobrancaNum)) return null;
    return computeSaleAmounts(PREVIEW_BASE, custoNum, cobrancaNum);
  }, [custoNum, cobrancaNum]);

  const alerta = cobrancaMenorQueCustoAlerta(
    Number.isNaN(custoNum) ? undefined : custoNum,
    Number.isNaN(cobrancaNum) ? undefined : cobrancaNum
  );

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const input: Partial<ClienteInput> = {
      nome: String(formData.get("nome") ?? "").trim(),
      percentual_custo: custoNum,
      percentual_cobranca: cobrancaNum,
    };
    const validationErrors = validateCliente(input);
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) return;

    startTransition(async () => {
      const result: ActionResult = cliente
        ? await updateCliente(cliente.id, formData)
        : await createCliente(formData);
      if (result.ok) {
        notify(cliente ? "Cliente atualizado." : "Cliente cadastrado.");
        onDone();
      } else {
        notify(result.error ?? "Erro ao salvar.", "error");
      }
    });
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <Input
        name="nome"
        label="Nome"
        required
        defaultValue={cliente?.nome}
        error={errors.nome}
        placeholder="Nome completo do cliente"
      />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Input
          name="telefone"
          label="Telefone"
          defaultValue={cliente?.telefone ?? ""}
          inputMode="tel"
          placeholder="(00) 00000-0000"
        />
        <Input
          name="chave_pix"
          label="Chave Pix"
          defaultValue={cliente?.chave_pix ?? ""}
          placeholder="CPF, e-mail, telefone ou aleatória"
        />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <Input
          name="percentual_custo"
          label="% Custo Fornecedor"
          required
          inputMode="decimal"
          value={custo}
          onChange={(e) => setCusto(e.target.value)}
          error={errors.percentual_custo}
          placeholder="50"
        />
        <Input
          name="percentual_cobranca"
          label="% Cobrança do Cliente"
          required
          inputMode="decimal"
          value={cobranca}
          onChange={(e) => setCobranca(e.target.value)}
          error={errors.percentual_cobranca}
          placeholder="65"
        />
      </div>

      {preview && (
        <div className="rounded-lg bg-primary/5 px-3 py-3 text-sm">
          <p className="text-ink-muted">
            Para um produto de <strong>{formatCurrency(PREVIEW_BASE)}</strong>:
          </p>
          <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1">
            <span>
              custo <strong>{formatCurrency(preview.valorCusto)}</strong>
            </span>
            <span>
              você cobra <strong>{formatCurrency(preview.valorCobrado)}</strong>
            </span>
            <span className={preview.lucro >= 0 ? "text-success" : "text-danger"}>
              lucro <strong>{formatCurrency(preview.lucro)}</strong>
            </span>
          </div>
        </div>
      )}

      {alerta && (
        <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-warning" role="alert">
          {alerta}
        </p>
      )}

      <Textarea
        name="notas"
        label="Notas"
        defaultValue={cliente?.notas ?? ""}
        placeholder="Observações sobre o cliente"
      />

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
