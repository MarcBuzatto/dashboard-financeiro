/**
 * Seed de demonstração (entregável opcional — seção 10).
 *
 * Insere clientes e vendas fictícias para um usuário existente, usando a chave
 * service_role (ignora RLS). Calcula custo/cobrado/lucro como snapshot, igual à
 * aplicação.
 *
 * Uso (PowerShell):
 *   $env:NEXT_PUBLIC_SUPABASE_URL="https://xxx.supabase.co"
 *   $env:SUPABASE_SERVICE_ROLE_KEY="..."
 *   $env:SEED_USER_ID="<uuid do usuario no Supabase Auth>"
 *   node scripts/seed.mjs
 */
import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const userId = process.env.SEED_USER_ID;

if (!url || !serviceKey || !userId) {
  console.error(
    "Defina NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY e SEED_USER_ID."
  );
  process.exit(1);
}

const supabase = createClient(url, serviceKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const round = (v) => Math.round((v + Number.EPSILON) * 100) / 100;

function ymd(daysAgo) {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return d.toISOString().slice(0, 10);
}

const CLIENTES = [
  { nome: "Ana Beatriz Souza", telefone: "(11) 98888-1111", chave_pix: "ana.souza@email.com", percentual_custo: 50, percentual_cobranca: 65, notas: "Compra recorrente de eletrônicos." },
  { nome: "Carlos Eduardo Lima", telefone: "(21) 97777-2222", chave_pix: "11122233344", percentual_custo: 50, percentual_cobranca: 70, notas: null },
  { nome: "Mariana Fagundes", telefone: "(31) 96666-3333", chave_pix: "(31) 96666-3333", percentual_custo: 48, percentual_cobranca: 60, notas: "Prefere entrega rápida." },
];

const PRODUTOS = [
  ["Fone Bluetooth JBL", 299.9, "entregue", 40],
  ["Smartwatch Xiaomi", 549.0, "pago_cliente", 25],
  ["Carregador Turbo 65W", 129.9, "pedido_feito", 10],
  ["Caixa de Som Portátil", 389.0, "repassado_fornecedor", 18],
  ["Teclado Mecânico", 459.9, "entregue", 60],
  ["Mouse Gamer RGB", 199.9, "com_problema", 5],
  ["Webcam Full HD", 249.0, "entregue", 35],
  ["Power Bank 20000mAh", 179.9, "cancelado", 12],
];

async function main() {
  console.log("Limpando dados de seed anteriores do usuário…");
  await supabase.from("vendas").delete().eq("user_id", userId);
  await supabase.from("clientes").delete().eq("user_id", userId);

  console.log("Inserindo clientes…");
  const { data: clientes, error: cErr } = await supabase
    .from("clientes")
    .insert(CLIENTES.map((c) => ({ ...c, user_id: userId })))
    .select();
  if (cErr) throw cErr;

  const vendas = [];
  let i = 0;
  for (const cliente of clientes) {
    for (const [descricao, valor, status, daysAgo] of PRODUTOS) {
      if (i % 3 !== clientes.indexOf(cliente) % 3) {
        i++;
        continue;
      }
      const valorCusto = round(valor * (cliente.percentual_custo / 100));
      const valorCobrado = round(valor * (cliente.percentual_cobranca / 100));
      vendas.push({
        user_id: userId,
        cliente_id: cliente.id,
        descricao_produto: descricao,
        valor_original_ml: valor,
        valor_custo: valorCusto,
        valor_cobrado: valorCobrado,
        lucro: round(valorCobrado - valorCusto),
        percentual_custo_snapshot: cliente.percentual_custo,
        percentual_cobranca_snapshot: cliente.percentual_cobranca,
        status,
        data_pedido: ymd(daysAgo),
        palavras_chave: ["demo", status],
      });
      i++;
    }
  }

  console.log(`Inserindo ${vendas.length} vendas…`);
  const { error: vErr } = await supabase.from("vendas").insert(vendas);
  if (vErr) throw vErr;

  console.log("Seed concluído com sucesso.");
}

main().catch((e) => {
  console.error("Falha no seed:", e.message);
  process.exit(1);
});
