import { Sparkles } from "lucide-react";
import { useTranslations } from "next-intl";
import { CatalogueShowcase } from "./catalogue-showcase";

export function ProductsCatalogue() {
  const t = useTranslations("catalogue");

  return (
    <section
      id="catalogue"
      className="min-h-screen flex flex-col justify-center py-16 md:py-24 border-t border-border bg-surface/30 relative"
    >
      <div className="container-page">
        <div className="stack gap-3 text-center max-w-3xl mx-auto mb-14">
          <span className="eyebrow mx-auto">
            <Sparkles className="size-3.5 text-primary" aria-hidden="true" />
            {t("eyebrow")}
          </span>
          <h2 className="text-3xl sm:text-4xl lg:text-[2.75rem] font-bold text-heading tracking-tight">
            {t("sectionTitle")}
          </h2>
          <p className="text-muted-foreground text-sm sm:text-base leading-relaxed">
            {t("sectionSubtitle")}
          </p>
        </div>

        <CatalogueShowcase />
      </div>
    </section>
  );
}
