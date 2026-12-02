/**
 * Extracts the client IP only from headers overwritten by the trusted edge proxy
 * (Cloudflare / Vercel / reverse proxy), never trusting client-spoofable leftmost
 * `x-forwarded-for` values.
 */
export function extractClientIp(headers?: Headers): string | undefined {
  if (!headers) return undefined;
  const cfIp = headers.get("cf-connecting-ip")?.trim();
  if (cfIp) return cfIp;
  const vercelIp = headers.get("x-vercel-forwarded-for")?.split(",")[0]?.trim();
  if (vercelIp) return vercelIp;
  const realIp = headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  return undefined;
}
