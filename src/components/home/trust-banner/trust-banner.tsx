import type { ReactNode } from "react";
import Image from "next/image";
import { MapPin } from "lucide-react";
import { useTranslations } from "next-intl";
import { getRoleCta } from "@/lib/role-cta";
import type { AuthenticatedUser } from "@/services/auth/guards";
import { RoleCtaLink } from "../role-cta-link";

interface TrustBannerProps {
  user?: AuthenticatedUser | null;
  ctaSlot?: ReactNode;
}

const SECTOR_KEYS = [
  "hospitality",
  "clinics",
  "offices",
  "restaurants",
  "families",
] as const;

const ORBIT_PINS = [
  {
    name: "Nguba",
    posClass: "top-6 left-1/4 -translate-x-1/2",
    src: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=100&q=80",
  },
  {
    name: "Muhumba",
    posClass: "top-1/4 right-3",
    src: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=100&q=80",
  },
  {
    name: "La Botte",
    posClass: "bottom-10 left-8",
    src: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=100&q=80",
  },
  {
    name: "Kadutu",
    posClass: "bottom-8 right-12",
    src: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=100&q=80",
  },
] as const;

export function TrustBanner({ user, ctaSlot }: TrustBannerProps = {}) {
  const t = useTranslations("trust");
  const cta = getRoleCta(user);

  return (
    <section
      id="zones"
      className="min-h-screen flex flex-col justify-center py-16 md:py-24 border-t border-border bg-background overflow-hidden"
    >
      <div className="container-page flex flex-col gap-14 md:gap-20">
        <div>
          <p className="text-sm sm:text-base font-bold text-primary mb-6 text-center lg:text-left">
            {t("sectorsHeading")}
          </p>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 border-y border-border divide-y sm:divide-y-0 sm:divide-x divide-border py-4 sm:py-6">
            {SECTOR_KEYS.map((key) => (
              <div
                key={key}
                className="flex flex-col items-center justify-center p-3 text-center"
              >
                <span className="font-display font-extrabold text-sm sm:text-base text-heading tracking-tight">
                  {t(`sectors.${key}.name`)}
                </span>
                <span className="text-[11px] text-muted-foreground font-medium mt-0.5">
                  {t(`sectors.${key}.role`)}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-center">
          <div className="lg:col-span-6 flex justify-center">
            <div className="relative size-90 sm:size-100 rounded-full bg-primary-soft/40 dark:bg-card/70 border border-primary/20 dark:border-border flex items-center justify-center p-6">
              <div className="size-36 sm:size-44 rounded-full bg-card shadow-md border border-border flex flex-col items-center justify-center p-4 text-center">
                <MapPin
                  className="size-7 text-primary mb-1 animate-bounce"
                  aria-hidden="true"
                />
                <span className="font-display font-extrabold text-sm sm:text-base text-heading leading-tight">
                  {t("mapBadgeTitle")}
                </span>
                <span className="text-[10px] text-muted-foreground">
                  {t("mapBadgeSubtitle")}
                </span>
              </div>

              {ORBIT_PINS.map((pin) => (
                <div
                  key={pin.name}
                  className={`absolute ${pin.posClass} flex items-center gap-2 bg-card px-3 py-1.5 rounded-full shadow-sm border border-border`}
                >
                  <div className="size-6 rounded-full overflow-hidden relative">
                    <Image
                      src={pin.src}
                      alt={pin.name}
                      fill
                      sizes="24px"
                      className="object-cover"
                    />
                  </div>
                  <span className="text-xs font-bold text-heading">
                    {pin.name}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-6 stack gap-4 text-left">
            <span className="text-sm font-bold text-primary">
              {t("coverageEyebrow")}
            </span>

            <h2 className="text-3xl sm:text-4xl lg:text-[2.75rem] font-bold text-heading leading-[1.15] tracking-tight">
              {t("coverageTitle")}
            </h2>

            <p className="text-sm sm:text-base text-muted-foreground leading-relaxed max-w-lg">
              {t("coverageDescription")}
            </p>

            <div className="pt-2">
              {ctaSlot ?? <RoleCtaLink roleKey={cta.roleKey} href={cta.href} />}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
