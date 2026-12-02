"use client";

import { useTranslations } from "next-intl";
import { UserCheck, X } from "lucide-react";
import type { AppLocale } from "@/i18n/config";
import { Button } from "@/components/ui/button";
import { WidgetLanguageMenu } from "./widget-language-menu";

interface WidgetHeaderProps {
  currentLocale: AppLocale;
  onClose: () => void;
}

export function WidgetHeader({ currentLocale, onClose }: WidgetHeaderProps) {
  const t = useTranslations("preferences");

  return (
    <div className="flex items-center justify-between px-4 pt-4 pb-3 border-b border-border shrink-0">
      <div className="flex items-center gap-2.5 min-w-0">
        <div className="size-8 rounded-full bg-primary/10 text-primary flex items-center justify-center shrink-0">
          <UserCheck className="size-4.5 stroke-[2.2]" aria-hidden="true" />
        </div>
        <div className="flex items-center gap-1.5 truncate">
          <span className="text-base font-bold text-heading truncate">
            {t("title")}
          </span>
          <span className="hidden sm:inline-block text-[11px] font-mono font-medium text-muted-foreground bg-muted px-1.5 py-0.5 rounded">
            {t("shortcut")}
          </span>
        </div>
      </div>

      <div className="flex items-center gap-1.5 shrink-0 ml-2">
        <WidgetLanguageMenu
          currentLocale={currentLocale}
          ariaLabel={t("language")}
        />

        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={onClose}
          aria-label={t("close")}
          className="min-h-11 min-w-11 rounded-full text-muted-foreground hover:text-heading press"
        >
          <X className="size-4.5 stroke-2" aria-hidden="true" />
        </Button>
      </div>
    </div>
  );
}
