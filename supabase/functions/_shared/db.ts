import { createClient, type SupabaseClient } from 'npm:@supabase/supabase-js@2';

let client: SupabaseClient | null = null;

/** Service-role client. Never expose this key outside edge functions. */
export function db(): SupabaseClient {
  if (!client) {
    const url = Deno.env.get('SUPABASE_URL');
    const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    if (!url || !key) throw new Error('SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY missing');
    client = createClient(url, key, { auth: { persistSession: false } });
  }
  return client;
}

export async function sha256Hex(text: string): Promise<string> {
  const data = new TextEncoder().encode(text);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
}

export function randomHex(bytes: number): string {
  const b = crypto.getRandomValues(new Uint8Array(bytes));
  return Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');
}

/** Checks a report's edit token; returns the report row or null. */
export async function reportWithToken(id: string, token: unknown) {
  if (typeof token !== 'string' || token.length < 32) return null;
  const { data, error } = await db()
    .from('reports')
    .select('id, edit_token_hash, send_status, followup')
    .eq('id', id)
    .maybeSingle();
  if (error || !data) return null;
  return (await sha256Hex(token)) === data.edit_token_hash ? data : null;
}
