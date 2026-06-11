/**
 * Status de venda e suas cores de badge, conforme seção 4.3 da especificação.
 * A transição entre status é livre (sem fluxo forçado).
 */
export const SALE_STATUSES = [
  "pedido_feito",
  "pago_cliente",
  "repassado_fornecedor",
  "entregue",
  "cancelado",
  "com_problema",
] as const;

export type SaleStatus = (typeof SALE_STATUSES)[number];

interface StatusMeta {
  label: string;
  /** Classe Tailwind de fundo/texto do badge. */
  badgeClass: string;
  description: string;
}

export const STATUS_META: Record<SaleStatus, StatusMeta> = {
  pedido_feito: {
    label: "Pedido feito",
    badgeClass: "bg-blue-100 text-blue-700",
    description: "Pedido registrado; nenhum pagamento ainda",
  },
  pago_cliente: {
    label: "Pago pelo cliente",
    badgeClass: "bg-amber-100 text-amber-700",
    description: "Cliente efetuou pagamento; fornecedor ainda não foi acionado",
  },
  repassado_fornecedor: {
    label: "Repassado ao fornecedor",
    badgeClass: "bg-violet-100 text-violet-700",
    description: "Valor repassado; aguardando entrega",
  },
  entregue: {
    label: "Entregue",
    badgeClass: "bg-green-100 text-green-700",
    description: "Produto entregue; operação concluída",
  },
  cancelado: {
    label: "Cancelado",
    badgeClass: "bg-red-100 text-red-700",
    description: "Venda cancelada (registrar motivo em Notas)",
  },
  com_problema: {
    label: "Com problema",
    badgeClass: "bg-orange-100 text-orange-700",
    description: "Situação pendente de resolução (ex: extravio, divergência)",
  },
};

export function statusLabel(status: SaleStatus): string {
  return STATUS_META[status].label;
}

/** Status que NÃO entram em cálculos de faturamento/lucro (seção 8.2). */
export function isRevenueStatus(status: SaleStatus): boolean {
  return status !== "cancelado";
}
