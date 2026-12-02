"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useTranslations } from "next-intl";
import type { RoleCtaInfo } from "@/lib/role-cta";

interface RoleCtaLinkProps {
  roleKey?: RoleCtaInfo["roleKey"];
  href?: string;
  disabled?: boolean;
}

export function RoleCtaLink({
  roleKey = "guest",
  href = "/houses",
  disabled = false,
}: RoleCtaLinkProps) {
  const t = useTranslations("hero");

  const ctaLabel =
    roleKey === "admin"
      ? t("ctaAdmin")
      : roleKey === "courier"
        ? t("ctaCourier")
        : roleKey === "house"
          ? t("ctaHouse")
          : t("ctaOrder");

  if (disabled) {
    return (
      <span
        aria-disabled="true"
        className="bg-primary text-primary-foreground text-base font-semibold min-h-12 px-7 py-3 rounded-xl inline-flex items-center gap-2 shadow-sm opacity-80 pointer-events-none select-none"
      >
        <span>{ctaLabel}</span>
        <ArrowRight className="size-4" aria-hidden="true" />
      </span>
    );
  }

  return (
    <Link
      href={href}
      className="bg-primary hover:bg-primary-hover text-primary-foreground text-base font-semibold min-h-12 px-7 py-3 rounded-xl inline-flex items-center gap-2 shadow-sm transition-all group press"
    >
      <span>{ctaLabel}</span>
      <ArrowRight
        className="size-4 transition-transform group-hover:translate-x-1"
        aria-hidden="true"
      />
    </Link>
  );
}
