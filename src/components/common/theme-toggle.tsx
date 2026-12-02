"use client";

import { useTheme } from "next-themes";
import { useTranslations } from "next-intl";
import { Laptop, Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

export function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  const t = useTranslations("preferences");

  const cycleTheme = () => {
    if (theme === "light") setTheme("dark");
    else if (theme === "dark") setTheme("system");
    else setTheme("light");
  };

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          onClick={cycleTheme}
          aria-label={t("toggleThemeAria")}
          className="min-h-11 min-w-11 rounded-full text-heading hover:text-primary transition-colors press"
        >
          {theme === "dark" ? (
            <Moon className="size-4" aria-hidden="true" />
          ) : theme === "light" ? (
            <Sun className="size-4" aria-hidden="true" />
          ) : (
            <Laptop className="size-4" aria-hidden="true" />
          )}
        </Button>
      </TooltipTrigger>
      <TooltipContent>
        {theme === "dark"
          ? t("themeDarkTooltip")
          : theme === "light"
            ? t("themeLightTooltip")
            : t("themeSystemTooltip")}
      </TooltipContent>
    </Tooltip>
  );
}
