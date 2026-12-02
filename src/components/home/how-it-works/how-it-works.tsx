import {
  Bike,
  CheckCheck,
  CheckCircle2,
  Smartphone,
  Sparkles,
} from "lucide-react";
import { useTranslations } from "next-intl";

const STEP_META = [
  { id: "declare", number: "01", icon: Smartphone },
  { id: "pickup", number: "02", icon: Bike },
  { id: "delivery", number: "03", icon: CheckCheck },
] as const;

export function HowItWorks() {
  const t = useTranslations("howItWorks");

  return (
    <section
      id="how-it-works"
      className="min-h-screen flex flex-col justify-center py-16 md:py-24 border-t border-border bg-surface/50 overflow-hidden"
    >
      <div className="container-page">
        <div className="stack gap-3 text-center max-w-3xl mx-auto mb-16">
          <span className="eyebrow mx-auto">{t("protocolEyebrow")}</span>
          <h2 className="text-3xl sm:text-4xl lg:text-[2.75rem] font-bold text-heading tracking-tight">
            {t("title")}
          </h2>
          <p className="text-muted-foreground text-sm sm:text-base leading-relaxed">
            {t("protocolSubtitle")}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 relative">
          {STEP_META.map((step) => {
            const Icon = step.icon;
            return (
              <div
                key={step.id}
                className="card card-interactive bg-card border border-border p-7 sm:p-8 flex flex-col justify-between relative group"
              >
                <div>
                  <div className="flex items-center justify-between mb-5">
                    <span className="font-display font-extrabold text-3xl text-primary/30 group-hover:text-primary transition-colors">
                      {step.number}
                    </span>
                    <span className="eyebrow bg-primary-soft text-primary font-bold text-xs">
                      {t(`cards.${step.id}.badge`)}
                    </span>
                  </div>

                  <div className="icon-tile size-12! mb-4 bg-primary text-primary-foreground shadow-soft group-hover:scale-105 transition-transform">
                    <Icon className="size-6" aria-hidden="true" />
                  </div>

                  <h3 className="text-lg font-bold text-heading mb-1">
                    {t(`cards.${step.id}.title`)}
                  </h3>
                  <p className="text-xs font-semibold text-primary mb-3">
                    {t(`cards.${step.id}.subtitle`)}
                  </p>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {t(`cards.${step.id}.description`)}
                  </p>
                </div>

                <div className="pt-5 mt-5 border-t border-border/60 flex items-center gap-1.5 text-xs text-heading font-semibold">
                  <CheckCircle2
                    className="size-4 text-success shrink-0"
                    aria-hidden="true"
                  />
                  <span>{t("cardFooterGuarantee")}</span>
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-10 card card-interactive bg-card border border-border p-5 sm:p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="size-10 rounded-xl bg-primary text-primary-foreground flex items-center justify-center shrink-0">
              <Sparkles className="size-5" aria-hidden="true" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-heading">
                {t("checkpointsTitle")}
              </h4>
              <p className="text-xs text-muted-foreground">
                {t("checkpointsDesc")}
              </p>
            </div>
          </div>
          <span className="eyebrow text-xs shrink-0 font-bold">
            {t("checkpointsBadge")}
          </span>
        </div>
      </div>
    </section>
  );
}
