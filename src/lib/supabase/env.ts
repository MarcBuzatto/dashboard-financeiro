/**
 * URL e chave do Supabase saneadas.
 *
 * Variáveis de ambiente podem chegar com caracteres invisíveis (BOM `﻿`,
 * espaços, quebras de linha) — por exemplo quando setadas via pipe no shell.
 * Um único desses caracteres no valor da chave quebra o `fetch` do navegador
 * com "String contains non ISO-8859-1 code point", pois a chave vai para o
 * header `apikey`/`Authorization`. URL e chave do Supabase são ASCII imprimível
 * sem espaços, então removemos tudo fora dessa faixa com segurança.
 */
export function sanitizeEnv(value: string | undefined): string {
  return (value ?? "").replace(/[^\x20-\x7E]/g, "").trim();
}

export const SUPABASE_URL = sanitizeEnv(process.env.NEXT_PUBLIC_SUPABASE_URL);
export const SUPABASE_ANON_KEY = sanitizeEnv(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
