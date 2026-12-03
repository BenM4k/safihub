import { Suspense, type ReactNode } from "react";
import type { Metadata } from "next";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getMessages } from "next-intl/server";
import { guardCourierRoute } from "@/services/auth";
import { CourierHeader } from "@/components/courier/courier-header";
import { CourierNavTabs } from "@/components/courier/courier-nav-tabs";
import { CourierPwaRegistrar } from "@/components/courier/courier-pwa-registrar";
import { CourierMissionsSkeleton } from "@/components/courier/courier-missions-skeleton";
import { BUKAVU_TIMEZONE } from "@/lib/format/locale-format";
import { constructMetadata } from "@/lib/seo";

const COURIER_CLIENT_NAMESPACES = [
  "courier",
  "appShell",
  "auth",
  "common",
  "errors",
  "mapLocation",
  "notifications",
  "photos",
  "preferences",
] as const;

export const metadata: Metadata = constructMetadata({
  title: "Espace Coursier",
  description: "Application mobile de collecte et livraison SafiHub pour coursiers.",
  noIndex: true,
});

function CourierShellFallback() {
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans antialiased text-slate-900 pb-16">
      <div className="sticky top-0 z-30 h-14 bg-slate-900 border-b border-slate-800 shadow-md" />
      <main className="flex-1 w-full max-w-md mx-auto px-4 py-4">
        <CourierMissionsSkeleton />
      </main>
      <div className="fixed bottom-0 left-0 right-0 z-30 h-16 bg-white border-t border-slate-200/90 shadow-lg" />
    </div>
  );
}

async function AuthenticatedCourierHeader() {
  const auth = await guardCourierRoute();
  return <CourierHeader courierName={auth.user.name || undefined} />;
}

async function CourierScopedIntl({ children }: { children: ReactNode }) {
  const [locale, messages] = await Promise.all([getLocale(), getMessages()]);

  const raw = messages as Record<string, unknown>;
  const courierMessages: Record<string, unknown> = {};
  for (const ns of COURIER_CLIENT_NAMESPACES) {
    if (ns in raw) {
      courierMessages[ns] = raw[ns];
    }
  }

  return (
    <NextIntlClientProvider
      locale={locale}
      messages={courierMessages}
      timeZone={BUKAVU_TIMEZONE}
    >
      <div className="min-h-screen bg-slate-50 flex flex-col font-sans antialiased text-slate-900 pb-16">
        <CourierPwaRegistrar />
        <Suspense fallback={<CourierHeader />}>
          <AuthenticatedCourierHeader />
        </Suspense>
        <main className="flex-1 w-full max-w-md mx-auto px-4 py-4">
          {children}
        </main>
        <CourierNavTabs />
      </div>
    </NextIntlClientProvider>
  );
}

export default function CourierLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <Suspense fallback={<CourierShellFallback />}>
      <CourierScopedIntl>{children}</CourierScopedIntl>
    </Suspense>
  );
}
