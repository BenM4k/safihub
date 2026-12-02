"use client";

import { useEffect, useState, type ComponentType } from "react";
import dynamic from "next/dynamic";
import { useTranslations } from "next-intl";
import {
  Camera,
  CheckCircle2,
  Clock,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { Tabs, TabsList, TabsTab } from "@ui-sdk/react/tabs";

const OrderTrackingCard = dynamic(
  () =>
    import("./status-cards/order-tracking-card").then(
      (m) => m.OrderTrackingCard
    ),
  { ssr: false }
);
const PartnerDashboardCard = dynamic(
  () =>
    import("./status-cards/partner-dashboard-card").then(
      (m) => m.PartnerDashboardCard
    ),
  { ssr: false }
);
const CataloguePricingCard = dynamic(
  () =>
    import("./status-cards/catalogue-pricing-card").then(
      (m) => m.CataloguePricingCard
    ),
  { ssr: false }
);
const ComboOrderCatalogueCard = dynamic(
  () =>
    import("./status-cards/combo-order-catalogue-card").then(
      (m) => m.ComboOrderCatalogueCard
    ),
  { ssr: false }
);
const ComboPartnerOpsCard = dynamic(
  () =>
    import("./status-cards/combo-partner-ops-card").then(
      (m) => m.ComboPartnerOpsCard
    ),
  { ssr: false }
);

const PAGE_VARIANTS: ReadonlyArray<{
  id: string;
  Component: ComponentType;
}> = [
  { id: "order", Component: OrderTrackingCard },
  { id: "partner", Component: PartnerDashboardCard },
  { id: "catalogue", Component: CataloguePricingCard },
  { id: "combo-order-catalogue", Component: ComboOrderCatalogueCard },
  { id: "combo-partner-ops", Component: ComboPartnerOpsCard },
];

export function HeroStatusCard() {
  const t = useTranslations("hero.statusCard");
  const [activeIndex, setActiveIndex] = useState(0);
  const [isDesktop, setIsDesktop] = useState(false);

  // Defer showcase card chunk loading cleanly to desktop viewports only
  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(min-width: 1024px)");
    const frameId = requestAnimationFrame(() => {
      setIsDesktop(mq.matches);
      if (mq.matches) {
        setActiveIndex(Math.floor(Math.random() * PAGE_VARIANTS.length));
      }
    });
    const onChange = (e: MediaQueryListEvent) => setIsDesktop(e.matches);
    mq.addEventListener("change", onChange);
    return () => {
      cancelAnimationFrame(frameId);
      mq.removeEventListener("change", onChange);
    };
  }, []);

  const ActivePage = PAGE_VARIANTS[activeIndex]?.Component ?? OrderTrackingCard;
  const activeKey = PAGE_VARIANTS[activeIndex]?.id ?? "order";

  return (
    <div className="hidden lg:block relative w-full max-w-[680px] font-sans">
      <div className="relative pt-8 pb-7 pl-0 pr-8">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 right-0 bottom-0 left-14 rounded-[1.75rem] bg-gradient-to-b from-primary/40 via-primary/25 to-primary/15 dark:from-primary/35 dark:via-primary/20 dark:to-primary/10"
        />

        <div className="relative z-10 rounded-2xl bg-card border border-border/70 shadow-lift overflow-hidden">
          <div
            key={activeKey}
            className="animate-fade-up min-h-[300px] max-h-[390px] overflow-hidden"
          >
            {isDesktop ? <ActivePage /> : null}
          </div>

          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-card via-card/80 to-transparent"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-0 w-8 bg-gradient-to-l from-card/75 to-transparent"
          />
        </div>

        <div className="relative z-10 mt-3.5 pl-10 pr-2 flex items-stretch gap-3">
          <div className="flex-1 min-w-0 space-y-2.5">
            <div className="rounded-xl bg-card border border-primary/25 px-3.5 py-2.5 shadow-soft flex items-center justify-between gap-3 animate-float">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="size-8 rounded-lg bg-primary-soft text-primary flex items-center justify-center shrink-0">
                  <Camera className="size-4" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-heading truncate">
                    {t("courierTitle")}
                  </p>
                  <p className="text-[11px] text-muted-foreground truncate">
                    {t("courierMeta")}
                  </p>
                </div>
              </div>
              <CheckCircle2
                className="size-4 text-primary shrink-0"
                aria-hidden="true"
              />
            </div>

            <div className="rounded-xl bg-card border border-border/80 px-3.5 py-2.5 shadow-soft flex items-center justify-between gap-3 animate-float [animation-delay:2.5s]">
              <div className="flex items-center gap-2.5 min-w-0 flex-1">
                <span className="size-8 rounded-lg bg-primary-soft text-primary flex items-center justify-center shrink-0">
                  <Clock className="size-4" aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-heading truncate">
                    {t("etaTitle")} · {t("etaWindow")}
                  </p>
                  <div className="flex items-center gap-2 mt-1">
                    <div className="h-1.5 flex-1 rounded-full bg-muted overflow-hidden">
                      <div className="h-full w-4/5 rounded-full bg-primary" />
                    </div>
                    <span className="text-[10px] font-semibold text-muted-foreground tabular-nums">
                      80%
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-col justify-between gap-2.5 shrink-0">
            <div className="size-13 rounded-2xl bg-success text-success-foreground shadow-card flex items-center justify-center">
              <ShieldCheck className="size-6" aria-hidden="true" />
            </div>
            <div className="relative size-13 rounded-2xl bg-primary text-primary-foreground shadow-card flex items-center justify-center">
              <Sparkles className="size-6" aria-hidden="true" />
              <span className="absolute -top-1.5 -right-1.5 size-5 rounded-full bg-destructive text-destructive-foreground text-[10px] font-bold flex items-center justify-center shadow-xs">
                1
              </span>
            </div>
          </div>
        </div>
      </div>

      <Tabs
        value={activeKey}
        onValueChange={(next) => {
          const idx = PAGE_VARIANTS.findIndex((v) => v.id === next);
          if (idx >= 0) setActiveIndex(idx);
        }}
        className="mt-4 pl-14"
      >
        <TabsList
          aria-label={t("showcaseNavAria")}
          className="flex items-center justify-center gap-2"
        >
          {PAGE_VARIANTS.map((variant, idx) => (
            <TabsTab
              key={variant.id}
              value={variant.id}
              aria-label={t("switchCardAria", { index: idx + 1 })}
              className="h-1.5 w-2 rounded-full bg-border-strong/50 hover:bg-primary/60 data-selected:w-8 data-selected:bg-primary transition-all duration-300 cursor-pointer"
            />
          ))}
        </TabsList>
      </Tabs>
    </div>
  );
}
