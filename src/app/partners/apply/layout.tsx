import type { ReactNode } from "react";
import { ScopedIntlProvider } from "@/lib/i18n/scoped-intl-provider";

export default function PartnerApplyLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <ScopedIntlProvider namespaces={["partnerApply"]}>
      {children}
    </ScopedIntlProvider>
  );
}
