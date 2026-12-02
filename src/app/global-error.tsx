"use client";

import { useEffect, useState } from "react";
import * as Sentry from "@sentry/nextjs";
import { Home, RefreshCw, ShieldAlert } from "lucide-react";
import { useRouter } from "next/navigation";
import { BrandLogoMark } from "@/components/common/brand-logo";
import { GLOBAL_ERROR_MESSAGES } from "@/lib/i18n/global-error-messages";

interface GlobalErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

function getInitialLocale(): "fr" | "en" | "sw" {
  if (typeof document === "undefined") return "fr";
  const match = document.cookie.match(/(?:^|;\s*)NEXT_LOCALE=([^;]+)/);
  if (!match?.[1]) return "fr";
  try {
    const savedLocale = decodeURIComponent(match[1]);
    return savedLocale === "en" || savedLocale === "sw" || savedLocale === "fr"
      ? savedLocale
      : "fr";
  } catch {
    return "fr";
  }
}

export default function GlobalError({ error, reset }: GlobalErrorProps) {
  const router = useRouter();
  const [locale] = useState<"fr" | "en" | "sw">(getInitialLocale);

  useEffect(() => {
    Sentry.captureException(error);
    console.error("Global application boundary error:", error);
  }, [error]);

  const t = GLOBAL_ERROR_MESSAGES[locale];

  return (
    <html lang={locale} className="h-full font-sans antialiased">
      <body className="flex min-h-full flex-col bg-background text-foreground justify-center items-center p-4 sm:p-6">
        <div className="w-full max-w-lg p-6 sm:p-10 rounded-3xl bg-card border border-border shadow-lg text-center flex flex-col items-center animate-enter">
          <div className="flex items-center gap-2.5 mb-8">
            <BrandLogoMark size="md" />
            <span className="font-display font-black text-2xl tracking-tight text-heading">
              Safi<span className="text-primary">Hub</span>
            </span>
          </div>

          <div className="size-16 rounded-2xl bg-warning/10 border border-warning/20 flex items-center justify-center text-warning mb-6">
            <ShieldAlert className="size-8" aria-hidden="true" />
          </div>

          <h1 className="font-black text-2xl sm:text-3xl tracking-tight text-heading mb-3">
            {t.technicalInterruption}
          </h1>

          <p className="text-muted-foreground text-sm sm:text-base leading-relaxed mb-6">
            {t.criticalErrorDesc}
          </p>

          {error.digest && (
            <div className="w-full mb-6 p-3 rounded-xl bg-muted border border-border text-xs font-mono text-muted-foreground text-center select-all">
              {t.referenceCode} : {error.digest}
            </div>
          )}

          <div className="flex flex-col sm:flex-row items-center gap-3 w-full">
            <button
              type="button"
              onClick={() => reset()}
              className="w-full sm:flex-1 min-h-11 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full text-sm font-semibold bg-primary text-primary-foreground hover:bg-primary-hover transition-colors shadow-xs cursor-pointer press"
            >
              <RefreshCw className="size-4" aria-hidden="true" />
              {t.retry}
            </button>
            <button
              type="button"
              onClick={() => {
                router.push("/");
              }}
              className="w-full sm:flex-1 min-h-11 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full text-sm font-semibold border border-border bg-card text-heading hover:bg-muted transition-colors shadow-xs cursor-pointer press"
            >
              <Home className="size-4" aria-hidden="true" />
              {t.backHome}
            </button>
          </div>
        </div>
      </body>
    </html>
  );
}
