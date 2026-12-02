import Link from "next/link";
import {
  ArrowLeft,
  Handshake,
  MapPin,
  Package,
  PhoneCall,
  ShieldCheck,
  Shirt,
  ShoppingBag,
  Store,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { BrandLogoMark } from "@/components/common/brand-logo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SAFIHUB_SUPPORT_WHATSAPP } from "@/lib/support-config";

export function NotFoundContent() {
  const t = useTranslations("notFound");

  const destinations = [
    {
      href: "/houses",
      title: t("catalogueShortcut"),
      icon: ShoppingBag,
    },
    {
      href: "/#services",
      title: t("servicesShortcut"),
      icon: Shirt,
    },
    {
      href: "/coverage",
      title: t("zonesShortcut"),
      icon: MapPin,
    },
    {
      href: "/orders",
      title: t("ordersShortcut"),
      icon: Package,
    },
    {
      href: "/partners/apply",
      title: t("partnerShortcut"),
      icon: Handshake,
    },
    {
      href: "/terms",
      title: t("termsShortcut"),
      icon: ShieldCheck,
    },
  ];

  return (
    <div className="container-page max-w-2xl text-center flex flex-col items-center animate-enter">
      <Badge
        variant="outline"
        className="mb-6 px-3.5 py-1 text-xs font-semibold text-primary border-primary/25 bg-primary/5"
      >
        {t("badge")}
      </Badge>

      <div className="relative mb-6 select-none">
        <span className="font-display font-black text-7xl sm:text-9xl tracking-tighter text-muted block">
          404
        </span>
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="size-16 sm:size-20 rounded-2xl bg-card border border-border flex items-center justify-center shadow-xs">
            <BrandLogoMark size="lg" />
          </div>
        </div>
      </div>

      <h1 className="font-display font-black text-2xl sm:text-4xl tracking-tight text-heading mb-4">
        {t("title")}
      </h1>

      <p className="text-muted-foreground text-sm sm:text-base leading-relaxed max-w-lg mb-8">
        {t("description")}
      </p>

      <div className="flex flex-col sm:flex-row items-center gap-3 w-full sm:w-auto mb-10">
        <Button
          asChild
          variant="contrast"
          size="pill"
          className="w-full sm:w-auto min-h-11 shadow-xs press"
        >
          <Link href="/">
            <ArrowLeft className="size-4 mr-2" aria-hidden="true" />
            {t("backHome")}
          </Link>
        </Button>
        <Button
          asChild
          variant="outline"
          size="pill"
          className="w-full sm:w-auto min-h-11 border-border hover:border-primary/40 press"
        >
          <Link href="/houses">
            <Store className="size-4 mr-2 text-primary" aria-hidden="true" />
            {t("browseHouses")}
          </Link>
        </Button>
      </div>

      <div className="w-full p-5 sm:p-6 rounded-3xl bg-muted/50 border border-border text-left mb-6">
        <div className="flex items-center gap-2 mb-4 font-bold text-heading text-xs sm:text-sm">
          <MapPin className="size-4 text-primary" aria-hidden="true" />
          <span>{t("usefulShortcuts")}</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
          {destinations.map((dest) => {
            const Icon = dest.icon;
            return (
              <Link
                key={dest.href}
                href={dest.href}
                className="group min-h-11 flex items-center gap-2.5 p-3 rounded-xl bg-card border border-border hover:border-primary/50 text-xs font-semibold text-heading hover:text-primary card-interactive"
              >
                <div className="size-7 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                  <Icon className="size-3.5 stroke-[2.2]" aria-hidden="true" />
                </div>
                <span className="truncate">{dest.title}</span>
              </Link>
            );
          })}
        </div>
      </div>

      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        <PhoneCall className="size-3.5 text-primary shrink-0" aria-hidden="true" />
        <span>
          {t("supportContact")}{" "}
          <a
            href={`tel:+${SAFIHUB_SUPPORT_WHATSAPP}`}
            className="font-bold text-heading hover:text-primary underline underline-offset-2 transition-colors ml-1"
          >
            +{SAFIHUB_SUPPORT_WHATSAPP.slice(0, 3)}{" "}
            {SAFIHUB_SUPPORT_WHATSAPP.slice(3, 6)}{" "}
            {SAFIHUB_SUPPORT_WHATSAPP.slice(6, 9)}{" "}
            {SAFIHUB_SUPPORT_WHATSAPP.slice(9)}
          </a>
        </span>
      </div>
    </div>
  );
}
