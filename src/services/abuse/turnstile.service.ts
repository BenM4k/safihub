import "server-only";
import { err, ok, type Result } from "@/lib/result";

const SITEVERIFY_URL =
  "https://challenges.cloudflare.com/turnstile/v0/siteverify";
const MAX_TOKEN_LENGTH = 2048;

interface TurnstileSiteverifyResponse {
  success: boolean;
  action?: string;
  hostname?: string;
  "error-codes"?: string[];
}

export interface VerifyTurnstileOptions {
  token: string | null | undefined;
  remoteIp?: string;
  expectedAction?: string;
  /** Test-only overrides */
  secretKeyOverride?: string;
  allowedHostnamesOverride?: string[];
  fetchImpl?: typeof fetch;
  forceVerify?: boolean;
}

function getAllowedHostnames(): string[] {
  const candidates = [
    process.env.BETTER_AUTH_URL,
    process.env.NEXT_PUBLIC_APP_URL,
    process.env.NODE_ENV !== "production" ? "http://localhost:3000" : undefined,
    process.env.NODE_ENV !== "production" ? "http://127.0.0.1:3000" : undefined,
  ];
  const hosts = new Set<string>();
  for (const raw of candidates) {
    if (!raw) continue;
    try {
      hosts.add(new URL(raw).hostname.toLowerCase());
    } catch {
      // Ignore malformed URL
    }
  }
  return [...hosts];
}

/**
 * Canonical server-side Cloudflare Turnstile `siteverify` check for public
 * non-auth forms (e.g. coverage requests, partner applications).
 * Auth endpoints are verified directly by Better Auth's `captcha` plugin.
 */
export async function verifyTurnstileToken(
  options: VerifyTurnstileOptions
): Promise<Result<true>> {
  const secretKey =
    options.secretKeyOverride ?? process.env.TURNSTILE_SECRET_KEY?.trim();

  if (!options.forceVerify) {
    if (process.env.NODE_ENV === "test") {
      return ok(true);
    }
    if (!secretKey && process.env.NODE_ENV !== "production") {
      return ok(true);
    }
  }

  if (!secretKey) {
    console.error(
      "[turnstile] TURNSTILE_SECRET_KEY is missing in production; rejecting request."
    );
    return err("CAPTCHA_VERIFICATION_FAILED");
  }

  const token = options.token?.trim() ?? "";
  if (!token || token.length > MAX_TOKEN_LENGTH) {
    return err("CAPTCHA_VERIFICATION_FAILED");
  }

  const body = new URLSearchParams({
    secret: secretKey,
    response: token,
    idempotency_key: crypto.randomUUID(),
  });
  if (options.remoteIp?.trim()) {
    body.set("remoteip", options.remoteIp.trim());
  }

  try {
    const fetchFn = options.fetchImpl ?? fetch;
    const response = await fetchFn(SITEVERIFY_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body,
      signal: AbortSignal.timeout(5000),
    });

    if (!response.ok) {
      return err("CAPTCHA_VERIFICATION_FAILED");
    }

    const data = (await response.json()) as TurnstileSiteverifyResponse;
    if (!data.success) {
      return err("CAPTCHA_VERIFICATION_FAILED");
    }

    if (
      options.expectedAction &&
      data.action &&
      data.action !== options.expectedAction
    ) {
      return err("CAPTCHA_VERIFICATION_FAILED");
    }

    const allowedHosts =
      options.allowedHostnamesOverride ?? getAllowedHostnames();
    if (
      data.hostname &&
      allowedHosts.length > 0 &&
      !allowedHosts.includes(data.hostname.toLowerCase())
    ) {
      return err("CAPTCHA_VERIFICATION_FAILED");
    }

    return ok(true);
  } catch {
    return err("CAPTCHA_VERIFICATION_FAILED");
  }
}
