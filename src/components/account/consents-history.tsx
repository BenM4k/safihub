"use client";

import { CheckCircle2, ShieldCheck } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { formatBukavuDate } from "@/lib/format/locale-format";
import type { ConsentDocumentType } from "@/dal";

interface ConsentsHistoryProps {
  consents: Array<{
    id: string;
    document: ConsentDocumentType;
    version: string;
    acceptedAt: Date;
  }>;
}

export function ConsentsHistory({ consents }: ConsentsHistoryProps) {
  const t = useTranslations("account");
  const locale = useLocale();

  const getDocName = (doc: ConsentDocumentType) => {
    switch (doc) {
      case "terms":
        return t("consentTerms");
      case "privacy":
        return t("consentPrivacy");
      case "photos":
        return t("consentPhotos");
      default:
        return doc;
    }
  };

  return (
    <div className="p-6 bg-card rounded-2xl border border-border shadow-2xs space-y-4">
      <div className="border-b border-border pb-3">
        <h2 className="text-base font-bold text-heading flex items-center gap-2">
          <ShieldCheck className="size-5 text-success" aria-hidden="true" />
          <span>{t("consentsTitle")}</span>
        </h2>
        <p className="text-xs text-muted-foreground mt-0.5">
          {t("consentsDesc")}
        </p>
      </div>

      <div className="space-y-3">
        {consents.map((c) => (
          <div
            key={c.id}
            className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3.5 rounded-xl bg-muted/40 border border-border"
          >
            <div className="flex items-center gap-2.5">
              <CheckCircle2
                className="size-4 text-success shrink-0"
                aria-hidden="true"
              />
              <div>
                <p className="text-sm font-bold text-heading">
                  {getDocName(c.document)}
                </p>
                <p className="text-xs text-muted-foreground">
                  {t("consentVersion", { version: c.version })}
                </p>
              </div>
            </div>

            <span className="text-[11px] font-medium text-muted-foreground self-start sm:self-auto">
              {t("consentAcceptedAt", {
                date: formatBukavuDate(c.acceptedAt, locale),
              })}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
