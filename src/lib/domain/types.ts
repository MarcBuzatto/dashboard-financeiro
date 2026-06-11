import type { SaleStatus } from "./status";

export interface Cliente {
  id: string;
  user_id: string;
  nome: string;
  telefone: string | null;
  chave_pix: string | null;
  percentual_custo: number;
  percentual_cobranca: number;
  notas: string | null;
  ativo: boolean;
  criado_em: string;
}

export interface Venda {
  id: string;
  user_id: string;
  cliente_id: string;
  descricao_produto: string;
  link_ml: string | null;
  valor_original_ml: number;
  valor_custo: number;
  valor_cobrado: number;
  lucro: number;
  percentual_custo_snapshot: number | null;
  percentual_cobranca_snapshot: number | null;
  status: SaleStatus;
  palavras_chave: string[] | null;
  endereco_entrega: string | null;
  notas: string | null;
  data_pedido: string;
  data_pagamento_cliente: string | null;
  data_repasse_fornecedor: string | null;
  criado_em: string;
}

/** Venda com o cliente embutido (join), usado em listagens e relatórios. */
export interface VendaComCliente extends Venda {
  cliente: Pick<Cliente, "id" | "nome"> | null;
}

export type ClienteInput = Pick<
  Cliente,
  "nome" | "telefone" | "chave_pix" | "percentual_custo" | "percentual_cobranca" | "notas"
>;

export type VendaInput = {
  cliente_id: string;
  descricao_produto: string;
  link_ml: string | null;
  valor_original_ml: number;
  status: SaleStatus;
  palavras_chave: string[];
  endereco_entrega: string | null;
  notas: string | null;
  data_pedido: string;
  data_pagamento_cliente: string | null;
  data_repasse_fornecedor: string | null;
};
