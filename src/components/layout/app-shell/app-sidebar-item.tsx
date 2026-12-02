"use client";

import Link from "next/link";
import {
  NavigationMenuItem,
  NavigationMenuLink,
} from "@ui-sdk/react/navigation-menu";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import type { AppShellNavItem } from "./types";

interface AppSidebarItemProps {
  item: AppShellNavItem;
  isActive: boolean;
  isCollapsed: boolean;
}

export function AppSidebarItem({
  item,
  isActive,
  isCollapsed,
}: AppSidebarItemProps) {
  const Icon = item.icon;
  const tourId = item.href.endsWith("/orders")
    ? "tour-nav-orders"
    : item.href.endsWith("/catalogue")
      ? "tour-nav-catalogue"
      : item.href.endsWith("/settlements")
        ? "tour-nav-settlements"
        : undefined;

  const linkNode = (
    <NavigationMenuLink
      current={isActive}
      render={<Link href={item.href} data-tour-id={tourId} />}
      className={cn(
        "flex items-center rounded-xl text-xs font-semibold transition-all group min-h-[44px] press",
        isCollapsed ? "justify-center p-2.5" : "gap-3 px-3 py-2.5",
        isActive
          ? "bg-primary text-primary-foreground font-bold shadow-xs"
          : "text-foreground hover:text-heading hover:bg-secondary"
      )}
    >
      <span className="relative inline-flex items-center justify-center shrink-0">
        <Icon
          className={cn(
            "size-4.5 shrink-0",
            isActive
              ? "text-primary-foreground"
              : "text-muted-foreground group-hover:text-heading"
          )}
          aria-hidden="true"
        />
        {isCollapsed && Boolean(item.badge) && (
          <span className="absolute -top-1 -right-1 size-2 rounded-full bg-warning ring-2 ring-card" />
        )}
      </span>

      {!isCollapsed && (
        <>
          <span className="truncate flex-1">{item.label}</span>
          {Boolean(item.badge) && (
            <span
              className={cn(
                "px-2 py-0.5 rounded-full text-[11px] font-bold shrink-0",
                isActive
                  ? "bg-primary-foreground/20 text-primary-foreground"
                  : "bg-warning-soft text-warning border border-warning/30 font-bold"
              )}
            >
              {item.badge}
            </span>
          )}
        </>
      )}
    </NavigationMenuLink>
  );

  return (
    <NavigationMenuItem>
      {isCollapsed ? (
        <Tooltip>
          <TooltipTrigger asChild>{linkNode}</TooltipTrigger>
          <TooltipContent side="right">{item.label}</TooltipContent>
        </Tooltip>
      ) : (
        linkNode
      )}
    </NavigationMenuItem>
  );
}
