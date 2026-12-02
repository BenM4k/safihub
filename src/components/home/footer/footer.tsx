import Link from "next/link";
import { useTranslations } from "next-intl";
import { BrandLogoMark } from "@/components/common/brand-logo";
import { FooterSocial } from "./footer-social";

export function Footer() {
  const t = useTranslations("footer");

  return (
    <footer className="bg-black text-white pt-16 pb-12 border-t border-slate-900">
      <div className="container-page flex flex-col justify-between min-h-90">
        {/* Main top columns matching reference footer.png */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10 lg:gap-16 xl:gap-20">
          {/* Left Column: Logo + Dark Follow us box */}
          <div className="lg:col-span-2 stack gap-5">
            <Link href="/" className="flex items-center gap-2.5 group">
              <BrandLogoMark size="md" variant="dark" />
              <span className="font-display font-black text-2xl tracking-tight text-white">
                Safi<span className="text-primary">Hub</span>
              </span>
            </Link>

            {/* Dark Social Box */}
            <FooterSocial />
          </div>

          {/* Column 1: Services */}
          <div className="stack gap-3 text-sm">
            <h4 className="font-bold text-slate-200">{t("servicesTitle")}</h4>
            <ul className="stack gap-2.5 text-slate-400 font-medium">
              <li>
                <Link
                  href="/#services"
                  className="hover:text-white transition-colors"
                >
                  {t("dailyClothing")}
                </Link>
              </li>
              <li>
                <Link
                  href="/#services"
                  className="hover:text-white transition-colors"
                >
                  {t("suitsCeremony")}
                </Link>
              </li>
              <li>
                <Link
                  href="/#services"
                  className="hover:text-white transition-colors"
                >
                  {t("beddingHome")}
                </Link>
              </li>
              <li>
                <Link
                  href="/#services"
                  className="hover:text-white transition-colors"
                >
                  {t("sneakers")}
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 2: Bukavu Zones */}
          <div className="stack gap-3 text-sm">
            <h4 className="font-bold text-slate-200">{t("bukavuTitle")}</h4>
            <ul className="stack gap-2.5 text-slate-400 font-medium">
              <li>
                <Link
                  href="/#zones"
                  className="hover:text-white transition-colors"
                >
                  {t("communeIbanda")}
                </Link>
              </li>
              <li>
                <Link
                  href="/#zones"
                  className="hover:text-white transition-colors"
                >
                  {t("communeKadutu")}
                </Link>
              </li>
              <li>
                <Link
                  href="/#zones"
                  className="hover:text-white transition-colors"
                >
                  {t("communeBagira")}
                </Link>
              </li>
              <li>
                <Link
                  href="/partners/apply"
                  className="hover:text-white transition-colors"
                >
                  {t("partnerHouses")}
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 3: Portails */}
          <div className="stack gap-3 text-sm">
            <h4 className="font-bold text-slate-200">{t("portalsTitle")}</h4>
            <ul className="stack gap-2.5 text-slate-400 font-medium">
              <li>
                <Link
                  href="/login"
                  className="hover:text-white transition-colors"
                >
                  {t("customerPortal")}
                </Link>
              </li>
              <li>
                <Link
                  href="/partner"
                  className="hover:text-white transition-colors"
                >
                  {t("housePortal")}
                </Link>
              </li>
              <li>
                <Link
                  href="/courier"
                  className="hover:text-white transition-colors"
                >
                  {t("courierPortal")}
                </Link>
              </li>
              <li>
                <Link
                  href="/partners/apply"
                  className="hover:text-primary transition-colors font-medium text-primary/90"
                >
                  {t("becomePartner")}
                </Link>
              </li>
              <li>
                <Link
                  href="/faq"
                  className="hover:text-white transition-colors"
                >
                  {t("faqHelp")}
                </Link>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom copyright row matching reference footer.png */}
        <div className="mt-14 pt-8 border-t border-slate-900 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <p>{t("copyright")}</p>

          <div className="flex items-center gap-6">
            <Link
              href="/security"
              className="hover:text-slate-300 transition-colors"
            >
              {t("securityLink")}
            </Link>
            <Link
              href="/terms"
              className="hover:text-slate-300 transition-colors"
            >
              {t("termsLink")}
            </Link>
            <Link
              href="/privacy"
              className="hover:text-slate-300 transition-colors"
            >
              {t("privacyLink")}
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
