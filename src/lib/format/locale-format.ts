export const BUKAVU_TIMEZONE = "Africa/Lubumbashi";

function resolveIntlLocale(locale?: string | null): string {
  if (!locale) return "fr-CD";
  if (locale === "fr") return "fr-CD";
  if (locale === "sw") return "sw-CD";
  if (locale === "en") return "en-US";
  return locale;
}

function toValidDate(value: Date | string | number | null | undefined): Date | null {
  if (value === null || value === undefined || value === "") return null;
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value;
  }
  const normalized =
    typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)
      ? `${value}T12:00:00Z`
      : value;
  const parsed = new Date(normalized);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

/**
 * Formats a calendar date in Bukavu timezone (Africa/Lubumbashi).
 */
export function formatBukavuDate(
  value: Date | string | number | null | undefined,
  locale?: string | null,
  options?: Intl.DateTimeFormatOptions
): string {
  const date = toValidDate(value);
  if (!date) return "—";

  const hasStyle = Boolean(options?.dateStyle || options?.timeStyle);
  const resolvedOptions: Intl.DateTimeFormatOptions = hasStyle
    ? { timeZone: BUKAVU_TIMEZONE, ...options }
    : {
        timeZone: BUKAVU_TIMEZONE,
        day: "numeric",
        month: "short",
        year: "numeric",
        ...options,
      };

  return new Intl.DateTimeFormat(
    resolveIntlLocale(locale),
    resolvedOptions
  ).format(date);
}

/**
 * Formats a clock time (HH:MM) in Bukavu timezone (Africa/Lubumbashi).
 */
export function formatBukavuTime(
  value: Date | string | number | null | undefined,
  locale?: string | null,
  options?: Intl.DateTimeFormatOptions
): string {
  const date = toValidDate(value);
  if (!date) return "—";

  const hasStyle = Boolean(options?.dateStyle || options?.timeStyle);
  const resolvedOptions: Intl.DateTimeFormatOptions = hasStyle
    ? { timeZone: BUKAVU_TIMEZONE, ...options }
    : {
        timeZone: BUKAVU_TIMEZONE,
        hour: "2-digit",
        minute: "2-digit",
        ...options,
      };

  return new Intl.DateTimeFormat(
    resolveIntlLocale(locale),
    resolvedOptions
  ).format(date);
}

/**
 * Formats date and time in Bukavu timezone (Africa/Lubumbashi).
 */
export function formatBukavuDateTime(
  value: Date | string | number | null | undefined,
  locale?: string | null,
  options?: Intl.DateTimeFormatOptions
): string {
  const date = toValidDate(value);
  if (!date) return "—";

  const hasStyle = Boolean(options?.dateStyle || options?.timeStyle);
  const resolvedOptions: Intl.DateTimeFormatOptions = hasStyle
    ? { timeZone: BUKAVU_TIMEZONE, ...options }
    : {
        timeZone: BUKAVU_TIMEZONE,
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        ...options,
      };

  return new Intl.DateTimeFormat(
    resolveIntlLocale(locale),
    resolvedOptions
  ).format(date);
}

/**
 * Formats an integer amount with locale-aware grouping and no currency suffix.
 */
export function formatInteger(
  amount: number | null | undefined,
  locale?: string | null
): string {
  const safe =
    typeof amount === "number" && Number.isFinite(amount)
      ? Math.round(amount)
      : 0;
  return new Intl.NumberFormat(resolveIntlLocale(locale), {
    maximumFractionDigits: 0,
  }).format(safe);
}

/**
 * Formats an integer CDF amount with locale-aware grouping and a single CDF suffix.
 */
export function formatCdf(
  amount: number | null | undefined,
  locale?: string | null
): string {
  return `${formatInteger(amount, locale)} CDF`;
}
