"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import {
  NavigationMenu,
  NavigationMenuList,
} from "@ui-sdk/react/navigation-menu";
import { cn } from "@/lib/utils";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { BrandLogoMark } from "@/components/common/brand-logo";
import { AppSidebarItem } from "./app-sidebar-item";
import type { AppShellNavGroup } from "./types";

interface AppSidebarProps {
  groups: AppShellNavGroup[];
  isCollapsed: boolean;
  brandTitle?: string;
  brandSubtitle?: string;
  footer?: ReactNode | ((isCollapsed: boolean) => ReactNode);
  className?: string;
}

export function AppSidebar({
  groups,
  isCollapsed,
  brandTitle = "SafiHub",
  brandSubtitle,
  footer,
  className,
}: AppSidebarProps) {
  const t = useTranslations("appShell.sidebar");
  const pathname = usePathname();
  const resolvedSubtitle = brandSubtitle || t("defaultSubtitle");

  function isItemActive(href: string, exactMatch?: boolean) {
    if (exactMatch) {
      return pathname === href;
    }
    return pathname === href || (href !== "/" && pathname.startsWith(href));
  }

  return (
    <aside
      aria-label={t("mainNavAria")}
      className={cn(
        "bg-card border-r border-border flex flex-col justify-between shrink-0 h-full transition-[width] duration-200 ease-in-out font-sans z-20",
        isCollapsed ? "w-[72px]" : "w-60",
        className
      )}
    >
      <ScrollArea className="flex-1 min-h-0">
        <div className="flex flex-col p-3 space-y-6">
          <div
            className={cn(
              "flex items-center px-1 py-1 min-h-[44px]",
              isCollapsed ? "justify-center" : "justify-between"
            )}
          >
            <Link
              href="/"
              className="flex items-center gap-2.5 min-w-0 group"
              title={`${brandTitle} — ${resolvedSubtitle}`}
            >
              <BrandLogoMark size="md" className="shrink-0" />
              {!isCollapsed && (
                <div className="flex flex-col min-w-0 transition-opacity duration-150">
                  <span className="font-display font-black text-base tracking-tight text-heading block leading-tight">
                    {brandTitle === "SafiHub" ? (
                      <>
                        Safi<span className="text-primary">Hub</span>
                      </>
                    ) : (
                      brandTitle
                    )}
                  </span>
                  <span className="text-[11px] font-semibold text-primary leading-none">
                    {resolvedSubtitle}
                  </span>
                </div>
              )}
            </Link>
          </div>

          <NavigationMenu
            orientation="vertical"
            aria-label={t("mainNavAria")}
            className="space-y-5 flex-1"
          >
            {groups.map((group, groupIdx) => (
              <div
                key={group.title ?? groupIdx}
                className="space-y-1"
                data-tour-id={
                  group.title ? "tour-nav-management-group" : undefined
                }
              >
                {!isCollapsed && group.title && (
                  <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider px-2.5 block mb-1">
                    {group.title}
                  </span>
                )}
                {isCollapsed && group.title && (
                  <Separator className="my-2 mx-2 w-auto" />
                )}
                <NavigationMenuList className="space-y-0.5 list-none m-0 p-0">
                  {group.items.map((item) => (
                    <AppSidebarItem
                      key={item.href}
                      item={item}
                      isActive={isItemActive(item.href, item.exactMatch)}
                      isCollapsed={isCollapsed}
                    />
                  ))}
                </NavigationMenuList>
              </div>
            ))}
          </NavigationMenu>
        </div>
      </ScrollArea>

      {footer && (
        <>
          <Separator />
          <div className="p-3 mt-auto">
            {typeof footer === "function" ? footer(isCollapsed) : footer}
          </div>
        </>
      )}
    </aside>
  );
}
