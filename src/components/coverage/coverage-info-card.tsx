import { getTranslations } from "next-intl/server";
import { MapPin, Truck, Clock, ShieldCheck } from "lucide-react";

export async function CoverageInfoCard() {
  const t = await getTranslations("coverage");

  const features = [
    {
      icon: Truck,
      title: t("feature1Title"),
      desc: t("feature1Desc"),
    },
    {
      icon: Clock,
      title: t("feature2Title"),
      desc: t("feature2Desc"),
    },
    {
      icon: ShieldCheck,
      title: t("feature3Title"),
      desc: t("feature3Desc"),
    },
  ];

  return (
    <div className="hidden lg:flex flex-col justify-center space-y-8 pr-4 animate-enter">
      <div className="space-y-3">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-bold w-fit">
          <MapPin className="size-3.5" aria-hidden="true" />
          <span>Bukavu • Ibanda • Kadutu • Bagira</span>
        </div>
        <h2 className="text-3xl font-black text-heading tracking-tight leading-tight">
          {t("infoTitle")}
        </h2>
        <p className="text-sm text-muted-foreground leading-relaxed max-w-md">
          {t("infoDesc")}
        </p>
      </div>

      <div className="space-y-4">
        {features.map((f, i) => {
          const Icon = f.icon;
          return (
            <div
              key={i}
              className="flex items-start gap-3.5 p-4 rounded-2xl bg-card border border-border shadow-2xs"
            >
              <div className="size-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                <Icon className="size-5" aria-hidden="true" />
              </div>
              <div className="space-y-0.5 min-w-0">
                <h3 className="text-sm font-bold text-heading">{f.title}</h3>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  {f.desc}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
