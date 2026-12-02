"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { LogOut, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { logoutAction } from "@/actions/auth.actions";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetTitle,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import type { AppShellNavGroup, AppShellUser } from "./types";

interface AppBottomNavMoreSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  moreGroups: AppShellNavGroup[];
  user?: AppShellUser | null;
  moreExtra?: ReactNode;
  isItemActive: (href: string, exactMatch?: boolean) => boolean;
}

export function AppBottomNavMoreSheet({
  open,
  onOpenChange,
  moreGroups,
  user,
  moreExtra,
  isItemActive,
}: AppBottomNavMoreSheetProps) {
  const t = useTranslations("appShell.bottomNav");

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        showCloseButton={false}
        aria-label={t("moreMenuAria")}
        className="md:hidden w-full bg-card rounded-t-3xl max-h-[85vh] overflow-y-auto p-5 gap-6 shadow-lift border-t border-border"
      >
        <div className="flex items-center justify-between pb-3 border-b border-border">
          <div>
            <SheetTitle className="font-display font-black text-base text-heading">
              {t("sheetTitle")}
            </SheetTitle>
            {user?.name && (
              <p className="text-xs text-muted-foreground">
                {t("signedInAs")}{" "}
                <strong className="text-foreground">{user.name}</strong>
              </p>
            )}
          </div>
          <SheetClose
            aria-label={t("closeMenuAria")}
            className="min-h-11 min-w-11 rounded-full bg-secondary text-muted-foreground flex items-center justify-center hover:bg-secondary/80 transition cursor-pointer press"
          >
            <X className="size-5" aria-hidden="true" />
          </SheetClose>
        </div>

        {moreExtra && <div className="pb-1">{moreExtra}</div>}

        <div className="space-y-4">
          {moreGroups.map((group, idx) => (
            <div key={group.title ?? idx} className="space-y-1.5">
              {group.title && (
                <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider block px-2">
                  {group.title}
                </span>
              )}
              <div className="grid gap-1">
                {group.items.map((item) => {
                  const isActive = isItemActive(item.href, item.exactMatch);
                  const Icon = item.icon;

                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => onOpenChange(false)}
                      aria-current={isActive ? "page" : undefined}
                      className={cn(
                        "flex items-center justify-between p-3 rounded-2xl text-xs font-semibold transition min-h-[44px] press",
                        isActive
                          ? "bg-primary text-primary-foreground font-bold shadow-xs"
                          : "bg-surface text-foreground hover:bg-secondary"
                      )}
                    >
                      <div className="flex items-center gap-3">
                        <Icon className="size-4.5 shrink-0" aria-hidden="true" />
                        <span>{item.label}</span>
                      </div>
                      {Boolean(item.badge) && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-warning-soft text-warning border border-warning/30">
                          {item.badge}
                        </span>
                      )}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        <div className="pt-2 border-t border-border">
          <form action={logoutAction} className="w-full">
            <Button
              type="submit"
              variant="ghost"
              className="w-full justify-center text-xs font-bold text-destructive hover:text-destructive hover:bg-destructive-soft h-11 rounded-2xl press"
            >
              <LogOut className="size-4 mr-2" aria-hidden="true" />
              <span>{t("logout")}</span>
            </Button>
          </form>
        </div>
      </SheetContent>
    </Sheet>
  );
}
