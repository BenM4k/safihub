"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Check, ChevronDown } from "lucide-react";
import { SUPPORTED_LOCALES, type AppLocale } from "@/i18n/config";
import { setLocaleAction } from "@/actions/locale";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Spinner } from "@/components/ui/spinner";

const LOCALE_DETAILS: Record<
  AppLocale,
  { nativeName: string; region: string }
> = {
  fr: { nativeName: "Français", region: "RDC • Bukavu" },
  en: { nativeName: "English", region: "International" },
  sw: { nativeName: "Kiswahili", region: "Kivu • Afrika ya Mashariki" },
};

interface WidgetLanguageMenuProps {
  currentLocale: AppLocale;
  ariaLabel: string;
}

export function WidgetLanguageMenu({
  currentLocale,
  ariaLabel,
}: WidgetLanguageMenuProps) {
  const tCommon = useTranslations("common");
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const handleSelect = (locale: AppLocale) => {
    if (locale === currentLocale) return;
    startTransition(async () => {
      await setLocaleAction(locale);
      router.refresh();
    });
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={isPending}
          aria-label={ariaLabel}
          className="min-h-11 px-2.5 text-xs font-bold uppercase gap-1 bg-muted/60 border-border text-heading hover:border-primary/40 press"
        >
          <span>{currentLocale}</span>
          {isPending ? (
            <Spinner className="size-3.5" aria-label={tCommon("loading")} />
          ) : (
            <ChevronDown className="size-3.5" aria-hidden="true" />
          )}
        </Button>
      </DropdownMenuTrigger>

      <DropdownMenuContent
        align="end"
        sideOffset={8}
        className="w-60 rounded-2xl border-border bg-popover p-1.5 shadow-lift"
      >
        <div className="px-2.5 py-1.5 text-[11px] font-bold text-muted-foreground border-b border-border mb-1">
          {tCommon("languageHeader")}
        </div>
        {SUPPORTED_LOCALES.map((loc) => {
          const isActive = loc === currentLocale;
          const details = LOCALE_DETAILS[loc];
          return (
            <DropdownMenuItem
              key={loc}
              onClick={() => handleSelect(loc)}
              className="min-h-11 flex items-center justify-between gap-2 rounded-xl px-2.5 py-2 cursor-pointer"
            >
              <div className="flex flex-col min-w-0">
                <span className="text-xs font-semibold text-heading leading-tight">
                  {details.nativeName}
                </span>
                <span className="text-[11px] text-muted-foreground leading-tight">
                  {details.region}
                </span>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <span className="text-[11px] uppercase font-mono font-bold px-1.5 py-0.5 rounded bg-muted text-muted-foreground">
                  {loc}
                </span>
                {isActive && (
                  <Check className="size-4 text-primary" aria-hidden="true" />
                )}
              </div>
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
