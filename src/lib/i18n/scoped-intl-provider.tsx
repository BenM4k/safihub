import type { ReactNode } from "react";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getMessages } from "next-intl/server";
import { BUKAVU_TIMEZONE } from "@/lib/format/locale-format";

/**
 * Namespaces excluded from the root public client bundle (`src/app/layout.tsx`)
 * and provided on demand by their dedicated route layouts.
 */
export const ROOT_STRIPPED_CLIENT_NAMESPACES = [
  "admin",
  "house",
  "courier",
  "account",
  "checkout",
  "partnerApply",
] as const;

export type StrippedClientNamespace =
  (typeof ROOT_STRIPPED_CLIENT_NAMESPACES)[number];

export function buildRootClientMessages(
  messages: Record<string, unknown>
): Record<string, unknown> {
  const filtered: Record<string, unknown> = { ...messages };
  for (const ns of ROOT_STRIPPED_CLIENT_NAMESPACES) {
    delete filtered[ns];
  }
  return filtered;
}

interface ScopedIntlProviderProps {
  namespaces: readonly StrippedClientNamespace[];
  children: ReactNode;
}

/**
 * Re-attaches route-specific client translation namespaces on top of the
 * base public client dictionary inside a route layout (e.g. `/account`,
 * `/checkout`, `/partners/apply`), preserving nav/footer/preferences keys.
 */
export async function ScopedIntlProvider({
  namespaces,
  children,
}: ScopedIntlProviderProps) {
  const [locale, messages] = await Promise.all([getLocale(), getMessages()]);
  const raw = messages as Record<string, unknown>;
  const scopedMessages = buildRootClientMessages(raw);

  for (const ns of namespaces) {
    if (ns in raw) {
      scopedMessages[ns] = raw[ns];
    }
  }

  return (
    <NextIntlClientProvider
      locale={locale}
      messages={scopedMessages}
      timeZone={BUKAVU_TIMEZONE}
    >
      {children}
    </NextIntlClientProvider>
  );
}
