import type { ReactNode } from "react";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getMessages } from "next-intl/server";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "@/components/theme-provider";
import { ClientShellAddons } from "@/components/common/client-shell-addons";
import { buildRootClientMessages } from "@/lib/i18n/scoped-intl-provider";
import { BUKAVU_TIMEZONE } from "@/lib/format/locale-format";

interface RootProvidersProps {
  children: ReactNode;
}

/**
 * Resolves the request locale and stripped root client dictionary on the server
 * inside RootLayout's null-fallback Suspense boundary so all streamed segments
 * and client leaves hydrate with matching translations.
 */
export async function RootProviders({ children }: RootProvidersProps) {
  const [locale, messages] = await Promise.all([getLocale(), getMessages()]);
  const clientMessages = buildRootClientMessages(
    messages as Record<string, unknown>
  );

  return (
    <NextIntlClientProvider
      locale={locale}
      messages={clientMessages}
      timeZone={BUKAVU_TIMEZONE}
    >
      <ThemeProvider
        attribute="class"
        defaultTheme="system"
        enableSystem
        storageKey="safihub_theme"
        disableTransitionOnChange
      >
        <TooltipProvider>
          {children}
          <ClientShellAddons />
        </TooltipProvider>
      </ThemeProvider>
    </NextIntlClientProvider>
  );
}
