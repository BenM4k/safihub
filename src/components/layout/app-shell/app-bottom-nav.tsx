"use client";

import { useEffect, useState, type ReactNode } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { MoreHorizontal } from "lucide-react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import type { AppShellNavGroup, AppShellNavItem, AppShellUser } from "./types";

const AppBottomNavMoreSheet = dynamic(
  () =>
    import("./app-bottom-nav-more-sheet").then(
      (m) => m.AppBottomNavMoreSheet
    ),
  { ssr: false }
);

interface AppBottomNavProps {
  tabs: AppShellNavItem[];
  moreGroups?: AppShellNavGroup[];
  user?: AppShellUser | null;
  moreExtra?: ReactNode;
  className?: string;
}

export function AppBottomNav({
  tabs,
  moreGroups = [],
  user,
  moreExtra,
  className,
}: AppBottomNavProps) {
  const t = useTranslations("appShell.bottomNav");
  const pathname = usePathname();
  const [isMoreOpen, setIsMoreOpen] = useState(false);

  useEffect(() => {
    if (
      !isMoreOpen ||
      typeof window === "undefined" ||
      typeof window.matchMedia !== "function"
    ) {
      return;
    }
    const mq = window.matchMedia("(min-width: 768px)");
    const handleChange = (e: MediaQueryListEvent | MediaQueryList) => {
      if (e.matches) setIsMoreOpen(false);
    };
    handleChange(mq);
    mq.addEventListener("change", handleChange);
    return () => mq.removeEventListener("change", handleChange);
  }, [isMoreOpen]);

  function isItemActive(href: string, exactMatch?: boolean) {
    if (exactMatch) {
      return pathname === href;
    }
    return pathname === href || (href !== "/" && pathname.startsWith(href));
  }

  const isMoreActive = moreGroups.some((group) =>
    group.items.some((item) => isItemActive(item.href, item.exactMatch))
  );

  return (
    <>
      <nav
        aria-label={t("mobileNavAria")}
        className={cn(
          "md:hidden fixed bottom-0 inset-x-0 z-40 bg-card/95 backdrop-blur-md border-t border-border shadow-nav px-2 pt-1.5 pb-[max(0.75rem,env(safe-area-inset-bottom))] font-sans",
          className
        )}
      >
        <div className="grid grid-cols-5 items-center justify-around gap-1 max-w-lg mx-auto">
          {tabs.slice(0, 4).map((tab) => {
            const isActive = isItemActive(tab.href, tab.exactMatch);
            const Icon = tab.icon;
            const tourId = tab.exactMatch
              ? "tour-mobile-tab-dashboard"
              : tab.href.endsWith("/orders")
                ? "tour-mobile-tab-orders"
                : tab.href.endsWith("/catalogue")
                  ? "tour-mobile-tab-catalogue"
                  : undefined;

            return (
              <Link
                key={tab.href}
                href={tab.href}
                data-tour-id={tourId}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "flex flex-col items-center justify-center min-h-[46px] rounded-xl py-1 px-1 transition relative press",
                  isActive
                    ? "text-primary font-bold"
                    : "text-muted-foreground hover:text-heading"
                )}
              >
                <div className="relative">
                  <Icon className="size-5 shrink-0" aria-hidden="true" />
                  {Boolean(tab.badge) && (
                    <span className="absolute -top-1 -right-2 px-1.5 py-0.2 rounded-full text-[10px] font-black bg-warning text-primary-foreground min-w-[16px] text-center leading-tight">
                      {tab.badge}
                    </span>
                  )}
                </div>
                <span className="text-[10px] tracking-tight mt-1 truncate max-w-full">
                  {tab.label}
                </span>
              </Link>
            );
          })}

          <button
            type="button"
            data-tour-id="tour-mobile-tab-more"
            aria-label={t("moreAria")}
            aria-expanded={isMoreOpen}
            onClick={() => setIsMoreOpen(true)}
            className={cn(
              "flex flex-col items-center justify-center min-h-[46px] rounded-xl py-1 px-1 transition relative cursor-pointer press",
              isMoreActive || isMoreOpen
                ? "text-primary font-bold"
                : "text-muted-foreground hover:text-heading"
            )}
          >
            <MoreHorizontal className="size-5 shrink-0" aria-hidden="true" />
            <span className="text-[10px] tracking-tight mt-1">
              {t("moreLabel")}
            </span>
          </button>
        </div>
      </nav>

      {isMoreOpen && (
        <AppBottomNavMoreSheet
          open={isMoreOpen}
          onOpenChange={setIsMoreOpen}
          moreGroups={moreGroups}
          user={user}
          moreExtra={moreExtra}
          isItemActive={isItemActive}
        />
      )}
    </>
  );
}
