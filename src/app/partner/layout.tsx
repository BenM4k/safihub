import { Suspense, type ReactNode } from "react";
import { getLocale, getMessages } from "next-intl/server";
import { NextIntlClientProvider } from "next-intl";
import { PartnerShellFallback } from "@/components/house/partner-shell-fallback";
import { BUKAVU_TIMEZONE } from "@/lib/format/locale-format";

async function PartnerScopedIntl({ children }: { children: ReactNode }) {
  const [locale, messages] = await Promise.all([getLocale(), getMessages()]);
  const raw = messages as Record<string, unknown>;
  const adminObj = raw.admin as Record<string, unknown> | undefined;
  const partnerMessages: Record<string, unknown> = { ...raw };

  // Strip the bulky admin namespace (~63KB) while keeping `admin.shared`
  // for shared UI primitives (e.g., ConfirmDialog, EmptyState) reused in partner screens.
  if (adminObj?.shared) {
    partnerMessages.admin = { shared: adminObj.shared };
  } else {
    delete partnerMessages.admin;
  }
  delete partnerMessages.courier;

  return (
    <NextIntlClientProvider
      locale={locale}
      messages={partnerMessages}
      timeZone={BUKAVU_TIMEZONE}
    >
      {children}
    </NextIntlClientProvider>
  );
}

export default function PartnerRootLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <Suspense fallback={<PartnerShellFallback />}>
      <PartnerScopedIntl>{children}</PartnerScopedIntl>
    </Suspense>
  );
}

