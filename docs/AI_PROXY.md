# AI proxy — the `ai-complete` Edge Function

Zyron's AI features (meal estimates from a name or a photo, the AI routine
generator, the weekly progress analysis) never call Groq or Gemini from the
device. The app calls one Supabase Edge Function, `ai-complete`, which holds the
model keys as **function secrets**, checks the caller is signed in, applies a
per-user quota and returns the model's JSON.

No AI key may live in an `EXPO_PUBLIC_*` variable (`.env`, EAS, Vercel): those
values are compiled into the native bundle and into the web export, where anyone
can read them.

| File | Role |
|---|---|
| `supabase/functions/ai-complete/index.ts` | the function: auth, validation, quota, refund |
| `supabase/functions/_shared/llm.ts`, `complete-json-photo.ts` | providers, models, fallback order, timeouts |
| `supabase/functions/_shared/cors.ts`, `supabase.ts` | browser-origin allowlist; caller and service-role clients |
| `supabase/migrations/20261126120000_ai_request_quota.sql` | `ai_requests`, `take_ai_quota()`, `refund_ai_quota_for()` (also section `[34]` of `zyron_database_setup.sql`) |
| `src/services/llm.ts` | app side: `completeJSON`, `completeJSONWithImage`, `AiError` |

The contract is Hokage's `ai-complete` contract, so the two apps can follow each
other. Two deliberate differences: Zyron's `user` limit is higher (the routine
generator sends the whole exercise catalog), and Zyron has none of Hokage's
meal-registration pieces (`estimate-meal`).

## Contract

`POST <project>/functions/v1/ai-complete` with the signed-in user's JWT
(`supabase.functions.invoke` adds it).

```
request   { system: string, user: string, image?: { base64: string, mimeType: string } }
response  200 { result: <the model's JSON, parsed>, provider: "groq" | "gemini" }
error     { error: string } with one of the statuses below
```

| Status | `error` | When | `AiError.kind` in the app |
|---|---|---|---|
| 400 | `invalid request` / `invalid image` | body isn't a JSON object, `system`/`user` missing or blank; image isn't `{ base64, mimeType }`, bad base64, unsupported type | `failed` |
| 401 | `unauthenticated` | no valid user session | `failed` |
| 403 | `origin not allowed` | browser origin not in `ALLOWED_ORIGINS` | `failed` |
| 405 | `method not allowed` | not a POST | `failed` |
| 413 | `request too large` / `prompt too long` / `image too large` | over the limits below | `too_large` |
| 429 | `rate limited` | the user's quota is spent | `rate_limited` |
| 502 | `AI request failed` | every provider failed or answered with non-JSON (the quota unit is refunded) | `failed` |
| 503 | `AI is unavailable` | `take_ai_quota()` failed: the migration isn't applied | `unavailable` |
| gateway | — | function not deployed or won't boot | `unavailable` |
| network | — | the request never left the device | `offline` |

**Limits.** `system` ≤ 6,000 characters. `user` ≤ 20,000 characters (the routine
generator's prompt is about 8,000 with the ~220-exercise library; the weekly
insight and meal estimates are about 2,000). `image.base64` ≤ 7,000,000
characters (≈ 5 MB; photos picked at quality 0.5 are typically 1–3 MB).
`mimeType`: `image/jpeg` (`image/jpg` is accepted as jpeg), `png`, `webp`,
`heic`, `heif`.

**Quota.** 30 requests per hour and 100 per day per user, taken by
`take_ai_quota()` after validation and before the model call. A request whose
model call fails (502) is given back by `refund_ai_quota_for()`, which only the
service role can run: a client that could refund itself could make unlimited
model calls. To change the limits, replace `take_ai_quota()` with new constants
in a new migration.

**Models** (`_shared/llm.ts`, the same lists Hokage uses). Text: Groq
`openai/gpt-oss-120b`, then `openai/gpt-oss-20b`, with Gemini as the fallback.
Photos: Gemini first, Groq vision `qwen/qwen3.8-27b` as the fallback. Gemini
tries `gemini-3.8-flash` (the optional `GEMINI_MODEL` secret replaces this
first choice), then `gemini-3.5-flash-lite`, then `gemini-2.5-flash`. Either key
alone is enough.

## Deploy (Zyron's own Supabase project)

> **Always pass `--project-ref`.** The Supabase CLI link in this checkout
> (`supabase/.temp`) still points at the old shared project, which is Hokage's
> now. `supabase secrets set …` without the flag would overwrite *Hokage's*
> secrets, its `ALLOWED_ORIGINS` included. `supabase projects list` shows which
> project is linked; compare the ref with Settings → General → Project ID of the
> Zyron project before you run anything.

1. **Migration.** Run `supabase/migrations/20261126120000_ai_request_quota.sql`
   in the Zyron project's SQL editor. A project bootstrapped from
   `zyron_database_setup.sql` after this change already has it (section `[34]`).
   Until it exists the function answers 503.
2. **Deploy.**
   `supabase functions deploy ai-complete --project-ref <ZYRON_PROJECT_REF>`
3. **Model keys** (new keys, see below). Either one alone works.
   `supabase secrets set GEMINI_API_KEY=... GROQ_API_KEY=... --project-ref <ZYRON_PROJECT_REF>`
   To keep the keys out of your shell history, put them in a local env file
   that is not committed and pass `--env-file <file>` instead.
4. **Web build only.** Allow the web app's origin(s): comma-separated, exact
   scheme + host (+ port), no trailing slash. The value is replaced as a whole.
   `supabase secrets set ALLOWED_ORIGINS=https://<web-domain>,http://localhost:8081 --project-ref <ZYRON_PROJECT_REF>`
   Native iOS/Android requests carry no `Origin` and need nothing.
5. **Check.** `supabase functions list --project-ref <ZYRON_PROJECT_REF>` and
   `supabase secrets list --project-ref <ZYRON_PROJECT_REF>` (names and digests
   only). Then, signed in, generate a routine or add a meal with AI estimate on;
   the call shows up in Dashboard → Edge Functions → `ai-complete` → Logs.

**Keys.** Create fresh keys for this and store them only as function secrets.
A key that was ever set as an `EXPO_PUBLIC_*` variable in a build that shipped
(EAS, Vercel, a local `.env` build) must be treated as public: revoke it at the
provider.

## When it doesn't work

| What you see | Look at |
|---|---|
| Every AI call fails (the insight falls back to the rule-based text, meals get no estimate) | Edge Function logs. 503 → migration not applied. "unavailable" with no log line → not deployed. 502 with `GROQ_API_KEY is not set` / `GEMINI_API_KEY is not set` → secrets missing for this project ref. |
| Works on the phone, fails in the browser | 403 `origin not allowed`: add the web origin to `ALLOWED_ORIGINS`, exactly as the browser shows it. |
| 429 | The user's 30/hour or 100/day is spent; it clears as old requests age out. |
| 401 `Invalid JWT` returned by the gateway before the function runs | Redeploy with `--no-verify-jwt`; the function authenticates the caller itself with `auth.getUser()`, so nothing is exposed without a valid user. |
