"use client";

import { useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { Check, RotateCcw } from "lucide-react";

interface WidgetFooterProps {
  onResetAll: () => void;
}

export function WidgetFooter({ onResetAll }: WidgetFooterProps) {
  const t = useTranslations("preferences");
  const [justReset, setJustReset] = useState(false);

  const handleReset = () => {
    onResetAll();
    setJustReset(true);
    setTimeout(() => setJustReset(false), 2000);
  };

  return (
    <div className="flex items-center justify-between px-4 py-3 bg-muted/40 border-t border-border shrink-0">
      <button
        type="button"
        onClick={handleReset}
        className="min-h-11 flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-border text-xs font-semibold text-heading hover:bg-muted transition-colors press"
      >
        {justReset ? (
          <>
            <Check className="size-3.5 text-success" aria-hidden="true" />
            <span className="text-success">{t("resetAllDone")}</span>
          </>
        ) : (
          <>
            <RotateCcw
              className="size-3.5 text-muted-foreground"
              aria-hidden="true"
            />
            <span>{t("resetAll")}</span>
          </>
        )}
      </button>

      <Link
        href="/privacy"
        className="min-h-11 inline-flex items-center text-[11px] text-muted-foreground hover:text-primary underline underline-offset-2 transition-colors px-1"
      >
        {t("statement")}
      </Link>
    </div>
  );
}
