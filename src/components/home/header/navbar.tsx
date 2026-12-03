import Link from "next/link";
import {
  NavigationMenu,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
} from "@ui-sdk/react/navigation-menu";
import { BrandLogoMark } from "@/components/common/brand-logo";
import { useTranslations } from "next-intl";
import { MobileNav } from "./mobile-nav";
import { Button } from "@/components/ui/button";
import { logoutAction } from "@/actions/auth.actions";
import { getRoleCta } from "@/lib/role-cta";
import { NotificationsInboxWidget } from "@/components/notifications/notifications-inbox-widget";
import type { AuthenticatedUser } from "@/services/auth/guards";

interface NavbarProps {
  variant?: "transparent" | "solid";
  user?: AuthenticatedUser | null;
}

export function Navbar({ variant = "transparent", user }: NavbarProps = {}) {
  const isSolid = variant === "solid";
  const tNav = useTranslations("nav");

  const cta = getRoleCta(user);
  const ctaHref = cta.href;
  const ctaLabel =
    cta.roleKey === "admin"
      ? tNav("adminPortal")
      : cta.roleKey === "courier"
        ? tNav("courierPortal")
        : cta.roleKey === "house"
          ? tNav("housePortal")
          : tNav("order");

  const isAuthenticated = Boolean(user && !user.isGuest);

  const navLinks = isAuthenticated
    ? [
        { href: "/houses", label: tNav("houses") },
        { href: "/cart", label: tNav("cart") },
        { href: "/orders", label: tNav("orders") },
        { href: "/account", label: tNav("account") },
      ]
    : [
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

        <NavigationMenu
          aria-label={tNav("mainNavAria")}
          className="hidden md:flex items-center bg-card/95 backdrop-blur-xs border border-border shadow-xs rounded-full px-2 py-1 text-xs sm:text-sm font-semibold text-foreground"
        >
          <NavigationMenuList className="flex items-center list-none m-0 p-0">
            {navLinks.map((item) => (
              <NavigationMenuItem key={item.href}>
                <NavigationMenuLink
                  render={<Link href={item.href} />}
                  className="inline-block px-4 py-1.5 rounded-full text-heading hover:text-primary transition-colors"
                >
                  {item.label}
                </NavigationMenuLink>
              </NavigationMenuItem>
            ))}
          </NavigationMenuList>
        </NavigationMenu>

        <div className="hidden sm:flex items-center gap-4">
          {isAuthenticated ? (
            <div className="flex items-center gap-3">
              <NotificationsInboxWidget />
              {cta.roleKey !== "guest" && cta.roleKey !== "customer" && (
                <Button asChild variant="outline" size="pill-sm" className="press">
                  <Link href={ctaHref}>{ctaLabel}</Link>
                </Button>
              )}
              <form action={logoutAction}>
                <Button
                  type="submit"
                  variant="ghost"
                  size="sm"
                  className="min-h-11 text-xs font-semibold text-heading hover:text-destructive press"
                >
                  {tNav("logout")}
                </Button>
              </form>
            </div>
          ) : (
            <div className="flex items-center gap-3">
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
          )}
        </div>

        <div className="flex md:hidden items-center gap-3">
          <Button
            asChild
            variant="contrast"
            size="sm"
            className="min-h-11 rounded-full text-xs font-semibold px-4 press"
          >
            <Link href={ctaHref}>{ctaLabel}</Link>
          </Button>
          <MobileNav user={user ?? null} />
        </div>
      </div>
    </header>
  );
}
