// Supabase clients for Zyron's Edge Functions. SUPABASE_URL, SUPABASE_ANON_KEY
// and SUPABASE_SERVICE_ROLE_KEY are provided to functions automatically (the
// CLI refuses to set SUPABASE_* secrets).

// jsr: is Deno's specifier scheme, which the app's ESLint import resolver can't follow.
// eslint-disable-next-line import/no-unresolved
import { createClient, type SupabaseClient } from 'jsr:@supabase/supabase-js@2';

/** A client acting as the caller: their own token + the anon key, so RLS
 *  applies to everything it reads and auth.uid() is the caller inside RPCs. */
export function callerClient(req: Request): SupabaseClient {
  return createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_ANON_KEY')!,
    { global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } } },
  );
}

/** Service-role client for privileged work (ai-complete uses it only to refund
 *  a failed call). The key never leaves the server. */
export function adminClient(): SupabaseClient {
  return createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
}
