import Image from "next/image";
import { getTranslations } from "next-intl/server";

/**
 * Right-side testimonial showcase panel on auth screens.
 */
export async function AuthSidebar() {
  const t = await getTranslations("auth");

  return (
    <aside
      aria-label={t("sidebarAria")}
      className="hidden lg:flex flex-col items-center justify-center p-8 xl:p-12 2xl:p-16 h-full"
    >
      <div className="w-full max-w-2xl bg-primary/10 dark:bg-card border border-border rounded-[2.25rem] p-8 xl:p-12 flex flex-col items-center justify-center shadow-xs">
        <div className="relative w-full aspect-16/10 rounded-2xl overflow-hidden shadow-sm bg-background/60">
          <Image
            src="/images/auth-showcase.jpg"
            alt={t("sidebarImageAlt")}
            fill
            sizes="(max-width: 1280px) 50vw, 640px"
            priority
            className="object-cover"
          />
        </div>

        <p className="mt-8 text-center text-sm xl:text-base font-medium text-muted-foreground leading-relaxed max-w-lg">
          {t("sidebarCaption")}
        </p>
      </div>
    </aside>
  );
}
