import { useTranslations } from "next-intl";
import { Skeleton } from "@/components/ui/skeleton";

export function FaqPageSkeleton() {
  const t = useTranslations("faq");

  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className="container-page flex flex-col items-center py-14 sm:py-20"
    >
      <span className="sr-only">{t("loadingFaq")}</span>
      <Skeleton className="h-6 w-36 rounded-full mb-4 animate-shimmer" />
      <Skeleton className="h-10 w-72 rounded-xl mb-3 animate-shimmer" />
      <Skeleton className="h-5 w-96 max-w-full rounded-lg mb-10 animate-shimmer" />
      <div className="w-full max-w-4xl lg:max-w-5xl space-y-4">
        {[1, 2, 3, 4].map((idx) => (
          <Skeleton
            key={idx}
            className="h-16 w-full rounded-2xl border border-border animate-shimmer"
          />
        ))}
      </div>
    </div>
  );
}
