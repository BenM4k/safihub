"use client";

import Image from "next/image";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { Sparkles } from "lucide-react";

export type AuthSidebarVariant =
  | "login"
  | "register"
  | "forgotPassword"
  | "resetPassword"
  | "verifyEmail";

export const VARIANT_MEDIA: Record<AuthSidebarVariant, { src: string }> = {
  login: { src: "/images/auth-login.jpg" },
  register: { src: "/images/auth-register.jpg" },
  forgotPassword: { src: "/images/auth-forgot-password.jpg" },
  resetPassword: { src: "/images/auth-reset-password.jpg" },
  verifyEmail: { src: "/images/auth-forgot-password.jpg" },
};

export function resolveSidebarVariant(
  pathname: string | null
): AuthSidebarVariant {
  if (!pathname) return "login";
  if (pathname.startsWith("/register") || pathname.startsWith("/sign-up")) {
    return "register";
  }
  if (pathname.startsWith("/forgot-password")) {
    return "forgotPassword";
  }
  if (pathname.startsWith("/reset-password")) {
    return "resetPassword";
  }
  if (pathname.startsWith("/verify-email")) {
    return "verifyEmail";
  }
  return "login";
}

/**
 * Full-height edge-to-edge editorial visual panel on auth screens.
 * Automatically adapts image and copy to the active auth flow.
 */
export function AuthSidebar() {
  const pathname = usePathname();
  const t = useTranslations("auth");
  const variant = resolveSidebarVariant(pathname);
  const { src } = VARIANT_MEDIA[variant];

  return (
    <aside
      aria-label={t("sidebarAria")}
      className="hidden lg:block lg:sticky lg:top-0 lg:h-dvh w-full relative overflow-hidden bg-slate-950"
    >
      <Image
        key={src}
        src={src}
        alt={t(`sidebar.${variant}.imageAlt`)}
        fill
        priority
        sizes="50vw"
        className="object-cover object-center transition-opacity duration-500"
      />

      {/* Contrast scrim for crisp typography over full-bleed photography */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-linear-to-t from-slate-950/85 via-slate-950/25 to-slate-950/10"
      />

      <div className="relative z-10 h-full flex flex-col justify-end p-10 xl:p-14 text-white">
        <div className="max-w-lg space-y-3 animate-enter">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 backdrop-blur-md border border-white/25 text-xs font-semibold tracking-wide text-white">
            <Sparkles className="size-3.5" aria-hidden="true" />
            <span>{t(`sidebar.${variant}.badge`)}</span>
          </span>
          <h2 className="text-2xl xl:text-3xl font-bold tracking-tight leading-snug text-white drop-shadow-xs">
            {t(`sidebar.${variant}.headline`)}
          </h2>
          <p className="text-sm xl:text-base text-white/85 leading-relaxed">
            {t(`sidebar.${variant}.caption`)}
          </p>
        </div>
      </div>
    </aside>
  );
}
