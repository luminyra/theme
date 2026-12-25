import { pageText } from "./text.ts";

// The failures of a sign-in that have words of their own: what the console
// finds itself, and the codes OpenID Connect gives ward's refusals.
const known = ["not_started", "mismatched", "misconfigured", "unreachable", "unanswered", "access_denied", "login_required", "temporarily_unavailable", "server_error", "invalid_grant"] as const;

// SignInError says why a sign-in at ward failed, in the language of the page
// at the time it is read. ward's own words for it, which are in English, stay
// in cause.
export class SignInError extends Error {
  readonly code: string;

  constructor(code: string, { status, cause }: { status?: number; cause?: unknown } = {}) {
    super(code, { cause });
    this.name = "SignInError";
    this.code = code;
    const key = known.find((k) => k === code) ?? "refused";
    Object.defineProperty(this, "message", { get: () => pageText()?.t(`login.errors.${key}`, { code, status }) ?? code });
  }
}
