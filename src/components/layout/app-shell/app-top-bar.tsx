"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import {
  ExternalLink,
  PanelLeftClose,
  PanelLeftOpen,
  Volume2,
  VolumeX,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { NotificationsInboxWidget } from "@/components/notifications/notifications-inbox-widget";
import { AppTopBarUserMenu } from "./app-top-bar-user-menu";
import type { AppShellUser } from "./types";

interface AppTopBarProps {
  leftContent?: ReactNode;
  rightExtra?: ReactNode;
  user?: AppShellUser | null;
  publicViewHref?: string;
  publicViewLabel?: string;
  soundEnabled?: boolean;
  onToggleSound?: () => void;
  isSidebarCollapsed?: boolean;
  onToggleSidebar?: () => void;
  className?: string;
}

export function AppTopBar({
  leftContent,
  rightExtra,
  user,
  publicViewHref,
  publicViewLabel,
  soundEnabled = true,
  onToggleSound,
  isSidebarCollapsed = false,
  onToggleSidebar,
  className,
}: AppTopBarProps) {
  const t = useTranslations("appShell.topBar");
  const resolvedPublicLabel = publicViewLabel || t("publicViewDefault");

  return (
    <header
      className={cn(
        "w-full bg-card border-b border-border shadow-xs sticky top-0 z-30 font-sans",
        className
      )}
    >
      <div className="w-full px-3 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 min-w-0 flex-1">
          {onToggleSidebar && (
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={onToggleSidebar}
                  aria-label={
                    isSidebarCollapsed
                      ? t("expandSidebarAria")
                      : t("collapseSidebarAria")
                  }
                  className="hidden md:inline-flex min-h-11 min-w-11 rounded-xl text-muted-foreground hover:text-heading hover:bg-secondary shrink-0 press"
                >
                  {isSidebarCollapsed ? (
                    <PanelLeftOpen className="size-4.5" aria-hidden="true" />
                  ) : (
                    <PanelLeftClose className="size-4.5" aria-hidden="true" />
                  )}
                </Button>
              </TooltipTrigger>
              <TooltipContent side="bottom">
                {isSidebarCollapsed
                  ? t("expandSidebarTooltip")
                  : t("collapseSidebarTooltip")}
              </TooltipContent>
            </Tooltip>
          )}
          {leftContent}
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          {onToggleSound && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={onToggleSound}
              aria-label={
                soundEnabled ? t("soundDisableAria") : t("soundEnableAria")
              }
              title={
                soundEnabled ? t("soundEnabledTitle") : t("soundDisabledTitle")
              }
              className="min-h-11 min-w-11 rounded-xl text-muted-foreground hover:text-heading hover:bg-secondary press"
            >
              {soundEnabled ? (
                <Volume2 className="size-4.5 text-primary" aria-hidden="true" />
              ) : (
                <VolumeX
                  className="size-4.5 text-muted-foreground"
                  aria-hidden="true"
                />
              )}
            </Button>
          )}

          <NotificationsInboxWidget />

          {publicViewHref && (
            <Link
              href={publicViewHref}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={resolvedPublicLabel}
              className="hidden lg:inline-flex min-h-11 items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-foreground bg-secondary hover:bg-primary-soft hover:text-primary hover:border-primary/20 border border-transparent transition press"
            >
              <span>{resolvedPublicLabel}</span>
              <ExternalLink
                className="size-3.5 text-muted-foreground"
                aria-hidden="true"
              />
            </Link>
          )}

          {rightExtra}

          <AppTopBarUserMenu
            user={user}
            publicViewHref={publicViewHref}
            publicViewLabel={resolvedPublicLabel}
          />
        </div>
      </div>
    </header>
  );
}
