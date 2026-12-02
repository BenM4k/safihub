export interface AuthOriginEnv {
  NODE_ENV?: string;
  BETTER_AUTH_URL?: string;
  NEXT_PUBLIC_APP_URL?: string;
  VERCEL_ENV?: string;
  VERCEL_URL?: string;
  VERCEL_BRANCH_URL?: string;
  VERCEL_PROJECT_PRODUCTION_URL?: string;
}

const IPV4_PATTERN = /^\d{1,3}(\.\d{1,3}){3}$/;

/**
 * Normalizes a URL or bare hostname (such as Vercel system env vars) into an origin.
 */
export function normalizeOrigin(raw: string | undefined): string | null {
  const trimmed = raw?.trim();
  if (!trimmed) return null;

  const withScheme = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;

  try {
    return new URL(withScheme).origin;
  } catch {
    return null;
  }
}

/**
 * Returns the `www.` or apex sibling origin for custom domains (excluding localhost,
 * IP literals, and `*.vercel.app` hostnames).
 */
export function getWwwSiblingOrigin(origin: string): string | null {
  try {
    const parsed = new URL(origin);
    const hostname = parsed.hostname.toLowerCase();

    if (
      hostname === "localhost" ||
      hostname.endsWith(".localhost") ||
      hostname.endsWith(".vercel.app") ||
      hostname.includes(":") ||
      IPV4_PATTERN.test(hostname)
    ) {
      return null;
    }

    const parts = hostname.split(".");
    const portSuffix = parsed.port ? `:${parsed.port}` : "";

    if (hostname.startsWith("www.") && parts.length >= 3) {
      return `${parsed.protocol}//${hostname.slice(4)}${portSuffix}`;
    }

    if (parts.length === 2) {
      return `${parsed.protocol}//www.${hostname}${portSuffix}`;
    }

    return null;
  } catch {
    return null;
  }
}

/**
 * Resolves the canonical Better Auth `baseURL` origin for the current runtime.
 * Vercel preview deployments prefer `VERCEL_BRANCH_URL` / `VERCEL_URL` over inherited
 * production `BETTER_AUTH_URL` / `NEXT_PUBLIC_APP_URL` values.
 */
export function resolveAuthBaseOrigin(
  env: AuthOriginEnv = process.env
): string {
  if (env.VERCEL_ENV === "preview") {
    return (
      normalizeOrigin(env.VERCEL_BRANCH_URL) ||
      normalizeOrigin(env.VERCEL_URL) ||
      normalizeOrigin(env.BETTER_AUTH_URL) ||
      normalizeOrigin(env.NEXT_PUBLIC_APP_URL) ||
      "http://localhost:3000"
    );
  }

  return (
    normalizeOrigin(env.BETTER_AUTH_URL) ||
    normalizeOrigin(env.NEXT_PUBLIC_APP_URL) ||
    normalizeOrigin(env.VERCEL_PROJECT_PRODUCTION_URL) ||
    normalizeOrigin(env.VERCEL_URL) ||
    "http://localhost:3000"
  );
}

/**
 * Resolves a canonical WebAuthn RP ID from the base origin, stripping a leading `www.`
 * so apex and `www.` origins share one valid Relying Party ID.
 */
export function resolvePasskeyRpId(baseOrigin: string): string {
  try {
    const hostname = new URL(baseOrigin).hostname.toLowerCase();
    if (hostname.startsWith("www.") && hostname.split(".").length >= 3) {
      return hostname.slice(4);
    }
    return hostname || "localhost";
  } catch {
    return "localhost";
  }
}

/**
 * Collects trusted origins for Better Auth CSRF/origin validation, including
 * `www.`/apex siblings, Vercel deployment URLs, and localhost wildcard ports in non-prod.
 */
export function resolveTrustedOrigins(
  env: AuthOriginEnv = process.env
): string[] {
  const baseOrigin = resolveAuthBaseOrigin(env);
  const rawCandidates = [
    baseOrigin,
    env.BETTER_AUTH_URL,
    env.NEXT_PUBLIC_APP_URL,
    env.VERCEL_PROJECT_PRODUCTION_URL,
    env.VERCEL_BRANCH_URL,
    env.VERCEL_URL,
  ];

  const origins = new Set<string>();
  for (const candidate of rawCandidates) {
    const normalized = normalizeOrigin(candidate);
    if (!normalized) continue;
    origins.add(normalized);
    const sibling = getWwwSiblingOrigin(normalized);
    if (sibling) {
      origins.add(sibling);
    }
  }

  if (env.NODE_ENV !== "production") {
    origins.add("http://localhost:3000");
    origins.add("http://localhost:3001");
    origins.add("http://127.0.0.1:3000");
    origins.add("http://127.0.0.1:3001");
    origins.add("http://localhost:*");
    origins.add("http://127.0.0.1:*");
  }

  return [...origins];
}

/**
 * Resolves exact origins accepted by `@better-auth/passkey` (`@simplewebauthn/server`
 * compares `expectedOrigin` strictly without wildcard matching).
 * Returns `undefined` outside production so the plugin verifies against the request
 * `Origin` header already validated by Better Auth's `originCheckMiddleware`.
 */
export function resolvePasskeyOrigins(
  env: AuthOriginEnv = process.env
): string[] | undefined {
  if (env.NODE_ENV !== "production") {
    return undefined;
  }
  return resolveTrustedOrigins(env).filter((origin) => !origin.includes("*"));
}
