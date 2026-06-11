/**
 * Validações de negócio (seções 4.1, 4.2 e 8.3 da especificação).
 * Funções puras retornando mensagens de erro por campo, reaproveitáveis em
 * client e server.
 */
import type { ClienteInput, VendaInput } from "./types";
import { todayISO } from "./datetime";

export type FieldErrors<T> = Partial<Record<keyof T, string>>;

export function validateCliente(input: Partial<ClienteInput>): FieldErrors<ClienteInput> {
  const errors: FieldErrors<ClienteInput> = {};

  const nome = input.nome?.trim() ?? "";
  if (nome.length < 3) {
    errors.nome = "O nome deve ter no mínimo 3 caracteres.";
  }

  const custo = input.percentual_custo;
  if (custo == null || Number.isNaN(custo) || custo < 0 || custo > 100) {
    errors.percentual_custo = "Informe um percentual entre 0 e 100.";
  }

  const cobranca = input.percentual_cobranca;
  if (cobranca == null || Number.isNaN(cobranca) || cobranca < 0 || cobranca > 100) {
    errors.percentual_cobranca = "Informe um percentual entre 0 e 100.";
  }

  return errors;
}

/**
 * Alerta (não bloqueante) quando a cobrança é menor que o custo — seção 4.1.
 * Retorna null quando não há alerta.
 */
export function cobrancaMenorQueCustoAlerta(
  percentualCusto: number | undefined,
  percentualCobranca: number | undefined
): string | null {
  if (percentualCusto == null || percentualCobranca == null) return null;
  if (percentualCobranca < percentualCusto) {
    return "A cobrança está menor que o custo: essa venda daria prejuízo.";
  }
  return null;
}

export function validateVenda(input: Partial<VendaInput>): FieldErrors<VendaInput> {
  const errors: FieldErrors<VendaInput> = {};

  if (!input.cliente_id) {
    errors.cliente_id = "Selecione um cliente.";
  }

  if (!input.descricao_produto || input.descricao_produto.trim().length === 0) {
    errors.descricao_produto = "Descreva o produto.";
  }

  const valor = input.valor_original_ml;
  if (valor == null || Number.isNaN(valor) || valor <= 0) {
    errors.valor_original_ml = "O valor original no ML deve ser maior que zero.";
  }

  if (!input.data_pedido) {
    errors.data_pedido = "Informe a data do pedido.";
  } else if (isFutureDate(input.data_pedido)) {
    errors.data_pedido = "A data do pedido não pode ser futura.";
  }

  return errors;
}

/** Verifica se uma data ISO (YYYY-MM-DD) é posterior a hoje (fuso de negócio). */
export function isFutureDate(iso: string, todayIso: string = todayISO()): boolean {
  return iso > todayIso;
}

export function hasErrors<T>(errors: FieldErrors<T>): boolean {
  return Object.keys(errors).length > 0;
}
