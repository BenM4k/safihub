/**
 * Validates and normalizes a redirect target so it is strictly a same-origin
 * relative path (prevents open redirects via protocol-relative `//evil.com`,
 * backslash tricks `/\evil.com`, or absolute URLs `https://evil.com`).
 */
export function toSafeRelativePath(
  raw: string | string[] | null | undefined,
  fallback = "/"
): string {
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (!value || typeof value !== "string") return fallback;

  const trimmed = value.trim();
  if (!trimmed.startsWith("/")) return fallback;
  if (trimmed.startsWith("//") || trimmed.startsWith("/\\")) return fallback;
  if (/[\r\n\0]/.test(trimmed)) return fallback;

  // Reject any control characters or encoded backslash/scheme bypass attempts
  try {
    const parsed = new URL(trimmed, "https://safihub.local");
    if (parsed.origin !== "https://safihub.local") {
      return fallback;
    }
    if (parsed.pathname.startsWith("//") || parsed.pathname.includes("\\")) {
      return fallback;
    }
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return fallback;
  }
}
