import type { TFunction } from "i18next";

// What a Supabase AuthError carries: an HTTP status and a stable error code.
type AuthFailure = { status?: number; code?: string; message?: string };

/**
 * Turns a failed sign-up into something a person can act on.
 *
 * Supabase answers 429, 400 and 422 for very different reasons (rate limit,
 * rejected address, weak password, existing account), but the form used to
 * discard the error and print "Something went wrong" for all of them. Known
 * cases get their own message; anything else keeps the generic one.
 *
 * In development builds the status and code are appended and logged, so a
 * misconfigured project (email sending, captcha, password rules) can be
 * diagnosed from the screen instead of guessed at.
 */
export function signUpErrorMessage(error: unknown, t: TFunction): string {
  const { status, code, message } = (error ?? {}) as AuthFailure;

  let text: string;
  if (
    status === 429 ||
    code === "over_email_send_rate_limit" ||
    code === "over_request_rate_limit"
  ) {
    text = t("auth.errorRateLimited");
  } else if (code === "weak_password") {
    text = t("auth.errorWeakPassword");
  } else if (code === "user_already_exists" || code === "email_exists") {
    text = t("auth.errorAlreadyRegistered");
  } else if (code === "email_address_invalid" || code === "email_address_not_authorized") {
    text = t("auth.errorEmailRejected");
  } else {
    text = t("common.somethingWentWrong");
  }

  if (__DEV__) {
    console.warn("[Auth] sign-up failed:", { status, code, message });
    return `${text} (${status ?? "no status"}${code != null ? ` ${code}` : ""})`;
  }
  return text;
}
