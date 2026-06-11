import type { SaleStatus } from "@/lib/domain/status";

export type Database = {
  public: {
    Tables: {
      clientes: {
        Row: {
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
        };
        Insert: {
          id?: string;
          user_id?: string;
          nome: string;
          telefone?: string | null;
          chave_pix?: string | null;
          percentual_custo: number;
          percentual_cobranca: number;
          notas?: string | null;
          ativo?: boolean;
          criado_em?: string;
        };
        Update: Partial<Database["public"]["Tables"]["clientes"]["Insert"]>;
        Relationships: [];
      };
      vendas: {
        Row: {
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
        };
        Insert: {
          id?: string;
          user_id?: string;
          cliente_id: string;
          descricao_produto: string;
          link_ml?: string | null;
          valor_original_ml: number;
          valor_custo: number;
          valor_cobrado: number;
          lucro?: number;
          percentual_custo_snapshot?: number | null;
          percentual_cobranca_snapshot?: number | null;
          status?: SaleStatus;
          palavras_chave?: string[] | null;
          endereco_entrega?: string | null;
          notas?: string | null;
          data_pedido: string;
          data_pagamento_cliente?: string | null;
          data_repasse_fornecedor?: string | null;
          criado_em?: string;
        };
        Update: Partial<Database["public"]["Tables"]["vendas"]["Insert"]>;
        Relationships: [
          {
            foreignKeyName: "vendas_cliente_id_fkey";
            columns: ["cliente_id"];
            referencedRelation: "clientes";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: {
      sale_status: SaleStatus;
    };
    CompositeTypes: Record<string, never>;
  };
};
