import Link from "next/link";
import { useTranslations } from "next-intl";
import { BrandLogoMark } from "@/components/common/brand-logo";
import { FooterSocial } from "./footer-social";

export function Footer() {
  const t = useTranslations("footer");

  return (
    <footer className="bg-heading text-background dark:bg-card dark:text-foreground pt-16 pb-12 border-t border-border/30 dark:border-border">
      <div className="container-page flex flex-col justify-between min-h-90">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10 lg:gap-16 xl:gap-20">
          <div className="lg:col-span-2 stack gap-5">
            <Link href="/" className="flex items-center gap-2.5 group w-fit">
              <BrandLogoMark size="md" variant="dark" />
              <span className="font-display font-black text-2xl tracking-tight text-background dark:text-heading">
                Safi<span className="text-primary">Hub</span>
              </span>
            </Link>

            <FooterSocial />
          </div>

          <div className="stack gap-3 text-sm">
            <h4 className="font-bold text-background/90 dark:text-heading">
              {t("servicesTitle")}
            </h4>
            <ul className="stack gap-2.5 text-background/70 dark:text-muted-foreground font-medium">
              <li>
                <Link
                  href="/#services"
                  className="hover:text-background dark:hover:text-heading transition-colors"
                >
                  {t("dailyClothing")}
                </Link>
              </li>
              <li>
                <Link
                  href="/#services"
                  className="hover:text-background dark:hover:text-heading transition-colors"
                >
                  {t("suitsCeremony")}
                </Link>
              </li>
              <li>
                <Link
                  href="/#services"
                  className="hover:text-background dark:hover:text-heading transition-colors"
                >
                  {t("beddingHome")}
                </Link>
              </li>
              <li>
                <Link
                  href="/#services"
                  className="hover:text-background dark:hover:text-heading transition-colors"
                >
                  {t("sneakers")}
                </Link>
              </li>
            </ul>
          </div>

          <div className="stack gap-3 text-sm">
            <h4 className="font-bold text-background/90 dark:text-heading">
              {t("bukavuTitle")}
            </h4>
            <ul className="stack gap-2.5 text-background/70 dark:text-muted-foreground font-medium">
              <li>
                <Link
                  href="/#zones"
                  className="hover:text-background dark:hover:text-heading transition-colors"
                >
                  {t("communeIbanda")}
                </Link>
              </li>
              <li>
                <Link
                  href="/#zones"
                  className="hover:text-background dark:hover:text-heading transition-colors"
                >
                  {t("communeKadutu")}
                </Link>
              </li>
              <li>
                <Link
                  href="/#zones"
                  className="hover:text-background dark:hover:text-heading transition-colors"
                >
                  {t("communeBagira")}
                </Link>
              </li>
              <li>
                <Link
                  href="/partners/apply"
                  className="hover:text-background dark:hover:text-heading transition-colors"
                >
                  {t("partnerHouses")}
                </Link>
              </li>
            </ul>
          </div>

          <div className="stack gap-3 text-sm">
            <h4 className="font-bold text-background/90 dark:text-heading">
              {t("portalsTitle")}
            </h4>
            <ul className="stack gap-2.5 text-background/70 dark:text-muted-foreground font-medium">
              <li>
                <Link
                  href="/login"
                  className="hover:text-background dark:hover:text-heading transition-colors"
                >
                  {t("customerPortal")}
                </Link>
              </li>
              <li>
                <Link
                  href="/partner"
                  className="hover:text-background dark:hover:text-heading transition-colors"
                >
                  {t("housePortal")}
                </Link>
              </li>
              <li>
                <Link
                  href="/courier"
                  className="hover:text-background dark:hover:text-heading transition-colors"
                >
                  {t("courierPortal")}
                </Link>
              </li>
              <li>
                <Link
                  href="/partners/apply"
                  className="hover:text-primary transition-colors font-semibold text-primary"
                >
                  {t("becomePartner")}
                </Link>
              </li>
              <li>
                <Link
                  href="/faq"
                  className="hover:text-background dark:hover:text-heading transition-colors"
                >
                  {t("faqHelp")}
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-14 pt-8 border-t border-background/15 dark:border-border flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-background/60 dark:text-muted-foreground">
          <p>{t("copyright")}</p>

          <div className="flex items-center gap-6">
            <Link
              href="/security"
              className="hover:text-background dark:hover:text-heading transition-colors"
            >
              {t("securityLink")}
            </Link>
            <Link
              href="/terms"
              className="hover:text-background dark:hover:text-heading transition-colors"
            >
              {t("termsLink")}
            </Link>
            <Link
              href="/privacy"
              className="hover:text-background dark:hover:text-heading transition-colors"
            >
              {t("privacyLink")}
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
