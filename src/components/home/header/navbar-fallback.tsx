"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { BrandLogoMark } from "@/components/common/brand-logo";
import { Button } from "@/components/ui/button";
import { MobileNav } from "./mobile-nav";

interface NavbarFallbackProps {
  variant?: "transparent" | "solid";
}

/**
 * Interactive guest-state navbar fallback reading translations from NextIntlClientProvider
 * so soft navigations and streaming shells show real nav links without shimmer pills.
 */
export function NavbarFallback({ variant = "transparent" }: NavbarFallbackProps) {
  const isSolid = variant === "solid";
  const tNav = useTranslations("nav");

  const navLinks = [
    { href: "/", label: tNav("home") },
    { href: "/houses", label: tNav("houses") },
    { href: "/partners/apply", label: tNav("becomePartner") },
  ];

  return (
    <header
      className={
        isSolid
          ? "sticky top-0 left-0 right-0 z-50 w-full bg-card/95 backdrop-blur-md border-b border-border shadow-2xs transition-all pointer-events-auto"
          : "fixed top-0 left-0 right-0 z-50 w-full bg-transparent transition-all pointer-events-none"
      }
    >
      <div className="w-full px-4 sm:px-6 lg:px-8 flex h-20 items-center justify-between gap-4 pointer-events-auto">
        <Link href="/" className="flex items-center gap-2.5 group shrink-0">
          <BrandLogoMark size="md" priority />
          <span className="font-display font-black text-2xl tracking-tight text-heading">
            Safi<span className="text-primary">Hub</span>
          </span>
        </Link>

        <nav
          aria-label={tNav("mainNavAria")}
          className="hidden md:flex items-center bg-card/95 backdrop-blur-xs border border-border shadow-xs rounded-full px-2 py-1 text-xs sm:text-sm font-semibold text-foreground"
        >
          <ul className="flex items-center list-none m-0 p-0">
            {navLinks.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className="inline-block px-4 py-1.5 rounded-full text-heading hover:text-primary transition-colors"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="hidden sm:flex items-center gap-3">
          <Link
            href="/login"
            className="min-h-11 inline-flex items-center text-sm font-semibold text-heading hover:text-primary transition-colors px-2"
          >
            {tNav("login")}
          </Link>
          <Button
            asChild
            variant="contrast"
            size="pill-sm"
            className="shadow-xs press"
          >
            <Link href="/register">{tNav("register")}</Link>
          </Button>
        </div>

        <div className="flex md:hidden items-center gap-3">
          <Button
            asChild
            variant="contrast"
            size="sm"
            className="min-h-11 rounded-full text-xs font-semibold px-4 press"
          >
            <Link href="/houses">{tNav("order")}</Link>
          </Button>
          <MobileNav user={null} />
        </div>
      </div>
    </header>
  );
}
