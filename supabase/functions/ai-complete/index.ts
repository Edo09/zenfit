// Zyron's AI: meal estimates (from a name or a photo), the AI routine
// generator and the weekly progress insight. The app builds the prompt; this
// function calls the model with the server-side keys (see ../_shared/llm.ts)
// so they never ship in the app bundle, and returns the parsed JSON:
//
//   { system, user, image?: { base64, mimeType } } → { result, provider }
//
// Any signed-in user may call it, within a per-user quota: take_ai_quota() in
// migration 20261126120000_ai_request_quota.sql, 30 requests/hour and 100/day.
// Native app requests carry no Origin, so ../_shared/cors.ts lets them
// through; the web build's origin has to be in ALLOWED_ORIGINS.
//
// Errors are { error } with a status: 400 invalid request/image, 401 not
// signed in, 403 browser origin not allowed, 405 not a POST, 413 too large,
// 429 quota spent, 502 the model call failed, 503 quota migration missing.
//
// A failed model call gives the request back through the service role
// (refund_ai_quota_for(), same migration), so outages don't use up quota.
// Clients can't call the refund themselves: they could refund every request
// and never run out.
//
// Apply the migration first (without it every request gets 503), then deploy
// and give the function the provider keys (see ../_shared/llm.ts). Always pass
// the project ref: this checkout's CLI link still points at the old shared
// project.
//   supabase functions deploy ai-complete --project-ref <ZYRON_PROJECT_REF>

import {
  completeJSONWithPhoto,
  IMAGE_TYPES,
  MAX_IMAGE_BASE64_CHARS,
  type PhotoInput,
} from '../_shared/complete-json-photo.ts';
import { json, withCors } from '../_shared/cors.ts';
import { adminClient, callerClient } from '../_shared/supabase.ts';

// The insight and the meal estimates are ~2 KB prompts, but the routine
// generator puts the whole exercise catalog in `user` (~8 KB for the
// 220-exercise library, more with the coach's own exercises), so that field
// gets more room than the system prompt. The caps only bound what one
// request can spend.
const MAX_SYSTEM_CHARS = 6000;
const MAX_USER_CHARS = 20_000;
const MAX_BODY_BYTES = MAX_IMAGE_BASE64_CHARS + MAX_SYSTEM_CHARS + MAX_USER_CHARS + 16_384;
const BASE64 = /^[A-Za-z0-9+/]+={0,2}$/;

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v);

/** Gives the request back after a failed model call. Best-effort: it must
 *  never hide the failure it follows, so problems are only logged. */
async function refundQuota(userId: string): Promise<void> {
  try {
    const { error } = await adminClient().rpc('refund_ai_quota_for', { p_user_id: userId });
    if (error) console.warn('refund_ai_quota_for failed (migration applied?):', error.message);
  } catch (e) {
    console.warn('refund_ai_quota_for failed:', e);
  }
}

Deno.serve(withCors(async (req) => {
  try {
    if (Number(req.headers.get('Content-Length') ?? 0) > MAX_BODY_BYTES) {
      return json({ error: 'request too large' }, 413);
    }

    const db = callerClient(req);
    const { data: { user } } = await db.auth.getUser();
    if (!user) return json({ error: 'unauthenticated' }, 401);

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return json({ error: 'invalid request' }, 400);
    }
    if (!isObj(body)) return json({ error: 'invalid request' }, 400);

    const system = typeof body.system === 'string' ? body.system.trim() : '';
    const prompt = typeof body.user === 'string' ? body.user.trim() : '';
    if (!system || !prompt) return json({ error: 'invalid request' }, 400);
    if (system.length > MAX_SYSTEM_CHARS || prompt.length > MAX_USER_CHARS) {
      return json({ error: 'prompt too long' }, 413);
    }

    let image: PhotoInput | undefined;
    if (body.image != null) {
      if (!isObj(body.image) || typeof body.image.base64 !== 'string' || typeof body.image.mimeType !== 'string') {
        return json({ error: 'invalid image' }, 400);
      }
      const base64 = body.image.base64.replace(/\s+/g, '');
      const mimeType = body.image.mimeType.toLowerCase() === 'image/jpg' ? 'image/jpeg' : body.image.mimeType.toLowerCase();
      if (base64.length > MAX_IMAGE_BASE64_CHARS) return json({ error: 'image too large' }, 413);
      if (!BASE64.test(base64) || !IMAGE_TYPES.has(mimeType)) return json({ error: 'invalid image' }, 400);
      image = { base64, mimeType };
    }

    // After validation, so a malformed request doesn't use up quota.
    const { data: allowed, error: quotaError } = await db.rpc('take_ai_quota');
    if (quotaError) {
      console.error('take_ai_quota failed (migration applied?):', quotaError);
      return json({ error: 'AI is unavailable' }, 503);
    }
    if (allowed !== true) return json({ error: 'rate limited' }, 429);

    try {
      const { json: result, provider } = await completeJSONWithPhoto({ system, user: prompt, image });
      return json({ result, provider }, 200);
    } catch (e) {
      // The model call failed (providers down, keys missing, bad output):
      // give the request back so an outage doesn't use up the user's quota.
      await refundQuota(user.id);
      throw e;
    }
  } catch (e) {
    console.error('ai-complete failed:', e);
    return json({ error: 'AI request failed' }, 502);
  }
}));
