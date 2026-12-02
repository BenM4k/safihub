import type { ReactNode } from "react";
import { ScopedIntlProvider } from "@/lib/i18n/scoped-intl-provider";

export default function CheckoutLayout({ children }: { children: ReactNode }) {
  return (
    <ScopedIntlProvider namespaces={["checkout"]}>
      {children}
    </ScopedIntlProvider>
  );
}
