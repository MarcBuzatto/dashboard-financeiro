/**
 * Agregações financeiras (seções 5, 6 e 8.2). Funções puras sobre arrays de
 * vendas — sem acesso a banco — para serem facilmente testáveis e reutilizadas
 * no servidor e na exportação Excel.
 *
 * Regra-base (8.2): vendas canceladas NÃO entram em faturamento, lucro ou
 * pendências. A data de referência de uma venda é `data_pedido`.
 */
import { roundMoney, profitMargin } from "@/lib/domain/calc";
import { isRevenueStatus, SALE_STATUSES, type SaleStatus } from "@/lib/domain/status";
import type { Venda, VendaComCliente } from "@/lib/domain/types";

function sum(values: number[]): number {
  return roundMoney(values.reduce((acc, v) => acc + v, 0));
}

export function mesDaVenda(venda: Pick<Venda, "data_pedido">): { ano: number; mes: number } {
  const [ano, mes] = venda.data_pedido.split("-");
  return { ano: Number(ano), mes: Number(mes) };
}

function noMes<T extends Pick<Venda, "data_pedido">>(vendas: T[], ano: number, mes: number): T[] {
  return vendas.filter((v) => {
    const ref = mesDaVenda(v);
    return ref.ano === ano && ref.mes === mes;
  });
}

const ativas = <T extends Pick<Venda, "status">>(vendas: T[]): T[] =>
  vendas.filter((v) => isRevenueStatus(v.status));

// ---------------------------------------------------------------------------
// Resumo financeiro (perfil do cliente — seção 6.3 / resumo geral mensal 6.1)
// ---------------------------------------------------------------------------
export interface ResumoFinanceiro {
  faturamento: number;
  custo: number;
  lucro: number;
  quantidade: number;
  ticketMedioLucro: number;
  margem: number;
  /** Soma de valor_cobrado de vendas em que o cliente ainda não pagou. */
  pendenteReceber: number;
}

export function resumoFinanceiro(vendas: Venda[]): ResumoFinanceiro {
  const validas = ativas(vendas);
  const faturamento = sum(validas.map((v) => v.valor_cobrado));
  const custo = sum(validas.map((v) => v.valor_custo));
  const lucro = sum(validas.map((v) => v.lucro));
  const quantidade = validas.length;
  const pendenteReceber = sum(
    vendas.filter((v) => v.status === "pedido_feito").map((v) => v.valor_cobrado)
  );
  return {
    faturamento,
    custo,
    lucro,
    quantidade,
    ticketMedioLucro: quantidade > 0 ? roundMoney(lucro / quantidade) : 0,
    margem: profitMargin(faturamento, lucro),
    pendenteReceber,
  };
}

export const resumoFinanceiroCliente = resumoFinanceiro;

// ---------------------------------------------------------------------------
// Dashboard — cards de métricas do mês (seção 5.1)
// ---------------------------------------------------------------------------
export interface MetricasMes {
  faturamento: number;
  lucro: number;
  vendasEmAberto: number;
  totalRecebidoPendente: number;
}

export function metricasMes(vendas: Venda[], ano: number, mes: number): MetricasMes {
  const doMes = noMes(vendas, ano, mes);
  const validas = ativas(doMes);
  return {
    faturamento: sum(validas.map((v) => v.valor_cobrado)),
    lucro: sum(validas.map((v) => v.lucro)),
    vendasEmAberto: doMes.filter(
      (v) => v.status === "pedido_feito" || v.status === "pago_cliente"
    ).length,
    totalRecebidoPendente: sum(
      doMes.filter((v) => v.status === "pedido_feito").map((v) => v.valor_cobrado)
    ),
  };
}

// ---------------------------------------------------------------------------
// Dashboard — ranking de clientes por lucro no mês (seção 5.2)
// ---------------------------------------------------------------------------
export interface RankingItem {
  clienteId: string;
  nome: string;
  lucro: number;
  quantidade: number;
}

export function rankingClientes(
  vendas: VendaComCliente[],
  ano: number,
  mes: number
): RankingItem[] {
  const validas = ativas(noMes(vendas, ano, mes));
  const mapa = new Map<string, RankingItem>();
  for (const v of validas) {
    const id = v.cliente_id;
    const nome = v.cliente?.nome ?? "—";
    const atual = mapa.get(id) ?? { clienteId: id, nome, lucro: 0, quantidade: 0 };
    atual.lucro = roundMoney(atual.lucro + v.lucro);
    atual.quantidade += 1;
    mapa.set(id, atual);
  }
  return Array.from(mapa.values()).sort((a, b) => b.lucro - a.lucro);
}

// ---------------------------------------------------------------------------
// Dashboard — pendências financeiras (seção 5.4)
// ---------------------------------------------------------------------------
export interface Pendencias {
  naoPagaram: { venda: VendaComCliente; valor: number }[];
  naoRepassadas: VendaComCliente[];
}

export function pendenciasFinanceiras(vendas: VendaComCliente[]): Pendencias {
  return {
    naoPagaram: vendas
      .filter((v) => v.status === "pedido_feito")
      .map((v) => ({ venda: v, valor: v.valor_cobrado })),
    naoRepassadas: vendas.filter((v) => v.status === "pago_cliente"),
  };
}

// ---------------------------------------------------------------------------
// Relatórios — agrupamento por status (seção 6.1)
// ---------------------------------------------------------------------------
export interface PorStatus {
  status: SaleStatus;
  quantidade: number;
  valor: number;
}

export function agruparPorStatus(vendas: Venda[]): PorStatus[] {
  return SALE_STATUSES.map((status) => {
    const doStatus = vendas.filter((v) => v.status === status);
    return {
      status,
      quantidade: doStatus.length,
      valor: sum(doStatus.map((v) => v.valor_cobrado)),
    };
  }).filter((s) => s.quantidade > 0);
}

// ---------------------------------------------------------------------------
// Relatórios — agrupamento por cliente (seção 6.1)
// ---------------------------------------------------------------------------
export interface PorCliente {
  clienteId: string;
  nome: string;
  quantidade: number;
  faturamento: number;
  custo: number;
  lucro: number;
  margem: number;
}

export function agruparPorCliente(vendas: VendaComCliente[]): PorCliente[] {
  const validas = ativas(vendas);
  const mapa = new Map<string, PorCliente>();
  for (const v of validas) {
    const id = v.cliente_id;
    const atual =
      mapa.get(id) ??
      ({
        clienteId: id,
        nome: v.cliente?.nome ?? "—",
        quantidade: 0,
        faturamento: 0,
        custo: 0,
        lucro: 0,
        margem: 0,
      } satisfies PorCliente);
    atual.quantidade += 1;
    atual.faturamento = roundMoney(atual.faturamento + v.valor_cobrado);
    atual.custo = roundMoney(atual.custo + v.valor_custo);
    atual.lucro = roundMoney(atual.lucro + v.lucro);
    mapa.set(id, atual);
  }
  return Array.from(mapa.values())
    .map((c) => ({ ...c, margem: profitMargin(c.faturamento, c.lucro) }))
    .sort((a, b) => b.lucro - a.lucro);
}

// ---------------------------------------------------------------------------
// Relatórios — visão anual: lucro/faturamento por mês (seção 6.2)
// ---------------------------------------------------------------------------
export interface MesResumo {
  mes: number;
  faturamento: number;
  custo: number;
  lucro: number;
  quantidade: number;
}

export function resumoAnual(vendas: Venda[], ano: number): MesResumo[] {
  return Array.from({ length: 12 }, (_, i) => {
    const mes = i + 1;
    const r = resumoFinanceiro(noMes(vendas, ano, mes));
    return {
      mes,
      faturamento: r.faturamento,
      custo: r.custo,
      lucro: r.lucro,
      quantidade: r.quantidade,
    };
  });
}
