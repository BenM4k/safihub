import type { ReactNode } from "react";
import { ScopedIntlProvider } from "@/lib/i18n/scoped-intl-provider";

export default function AccountLayout({ children }: { children: ReactNode }) {
  return (
    <ScopedIntlProvider namespaces={["account"]}>
      {children}
    </ScopedIntlProvider>
  );
}
