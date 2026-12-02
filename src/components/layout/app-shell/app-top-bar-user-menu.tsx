"use client";

import Link from "next/link";
import { ChevronDown, ExternalLink, LogOut, User } from "lucide-react";
import { useTranslations } from "next-intl";
import { logoutAction } from "@/actions/auth.actions";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { AppShellUser } from "./types";

interface AppTopBarUserMenuProps {
  user?: AppShellUser | null;
  publicViewHref?: string;
  publicViewLabel: string;
}

export function AppTopBarUserMenu({
  user,
  publicViewHref,
  publicViewLabel,
}: AppTopBarUserMenuProps) {
  const t = useTranslations("appShell.topBar");

  const roleLabel =
    user?.role === "house"
      ? t("houseManagerRole")
      : user?.role || t("memberRole");

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={t("userMenuAria")}
        className="min-h-11 flex items-center gap-2 p-1.5 rounded-xl hover:bg-secondary transition cursor-pointer press"
      >
        <div className="size-8 rounded-full bg-primary-soft text-primary flex items-center justify-center font-bold text-xs">
          {user?.name ? (
            user.name.slice(0, 2).toUpperCase()
          ) : (
            <User className="size-4" aria-hidden="true" />
          )}
        </div>
        <div className="hidden sm:flex flex-col text-left">
          <span className="text-xs font-bold text-heading leading-tight max-w-[120px] truncate">
            {user?.name || t("partnerFallback")}
          </span>
          <span className="text-[10px] text-muted-foreground leading-tight capitalize">
            {roleLabel}
          </span>
        </div>
        <ChevronDown
          className="size-3 text-muted-foreground hidden sm:block"
          aria-hidden="true"
        />
      </DropdownMenuTrigger>

      <DropdownMenuContent
        align="end"
        sideOffset={8}
        className="w-56 rounded-2xl bg-card border border-border shadow-lift py-2 px-0"
      >
        <div className="px-4 py-2 border-b border-border">
          <p className="text-xs font-bold text-heading truncate">
            {user?.name || t("partnerFullFallback")}
          </p>
          <p className="text-[11px] text-muted-foreground truncate">
            {user?.email || t("partnerConnectedDesc")}
          </p>
        </div>

        {publicViewHref && (
          <DropdownMenuItem
            asChild
            className="lg:hidden min-h-11 flex items-center justify-between px-4 py-2 text-xs font-semibold text-foreground rounded-none"
          >
            <Link
              href={publicViewHref}
              target="_blank"
              rel="noopener noreferrer"
            >
              <span>{publicViewLabel}</span>
              <ExternalLink
                className="size-3.5 text-muted-foreground"
                aria-hidden="true"
              />
            </Link>
          </DropdownMenuItem>
        )}

        <DropdownMenuSeparator className="my-1 mx-0" />

        <form action={logoutAction}>
          <button
            type="submit"
            className="w-full min-h-11 flex items-center gap-2 px-4 py-2 text-xs font-semibold text-destructive hover:bg-destructive-soft transition cursor-pointer"
          >
            <LogOut className="size-3.5" aria-hidden="true" />
            <span>{t("logout")}</span>
          </button>
        </form>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
