import type { ReactNode } from "react";
import { Check } from "lucide-react";
import { useTranslations } from "next-intl";
import { getRoleCta } from "@/lib/role-cta";
import type { AuthenticatedUser } from "@/services/auth/guards";
import type { NeighborhoodRecord } from "@/dal";
import { RoleCtaLink } from "../role-cta-link";
import { HeroStatusCard } from "./hero-status-card";
import { NeighborhoodChecker } from "./neighborhood-checker";

interface HeroSectionProps {
  user?: AuthenticatedUser | null;
  neighborhoods?: NeighborhoodRecord[];
  ctaSlot?: ReactNode;
  neighborhoodSlot?: ReactNode;
}

export function HeroSection({
  user,
  neighborhoods = [],
  ctaSlot,
  neighborhoodSlot,
}: HeroSectionProps = {}) {
  const t = useTranslations("hero");
  const cta = getRoleCta(user);

  return (
    <section className="relative min-h-[calc(100dvh-4.5rem)] flex items-center pt-38 pb-12 sm:pt-32 sm:pb-16 md:py-16 bg-background overflow-hidden">
      <div
        aria-hidden="true"
        className="hidden lg:block pointer-events-none absolute top-1/2 left-[46%] -translate-y-1/2 -translate-x-1/2 w-[560px] h-[560px] rounded-full bg-primary/15 dark:bg-primary/20 blur-[120px]"
      />
      <div className="container-page relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-10 items-center">
          <div className="lg:col-span-5 stack gap-5 text-left animate-enter">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full bg-success-soft text-success border border-success/20">
                <Check className="size-3 stroke-3" aria-hidden="true" />{" "}
                {t("badgeCompliant")}
              </span>
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full bg-success-soft text-success border border-success/20">
                <Check className="size-3 stroke-3" aria-hidden="true" />{" "}
                {t("badgeSecure")}
              </span>
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full bg-success-soft text-success border border-success/20">
                <Check className="size-3 stroke-3" aria-hidden="true" />{" "}
                {t("badgeBukavu")}
              </span>
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-[3.35rem] font-bold text-heading tracking-tight leading-[1.08]">
              {t("titleLine1")} <br />
              {t("titleLine2")} <br />
              <span className="text-primary">{t("titleLine3")}</span>
            </h1>

            <p className="text-sm sm:text-base text-muted-foreground leading-relaxed max-w-sm">
              {t("description")}
            </p>

            <div className="pt-1 flex flex-wrap items-center gap-3">
              {ctaSlot ?? <RoleCtaLink roleKey={cta.roleKey} href={cta.href} />}
            </div>

            {neighborhoodSlot ??
              (neighborhoods.length > 0 && (
                <NeighborhoodChecker neighborhoods={neighborhoods} />
              ))}
          </div>

          <div className="hidden lg:flex lg:col-span-7 justify-end w-full">
            <HeroStatusCard />
          </div>
        </div>
      </div>
    </section>
  );
}
