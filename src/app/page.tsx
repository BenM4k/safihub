import { Suspense } from "react";
import type { Metadata } from "next";
import { cacheLife } from "next/cache";
import { getLocale, getTranslations } from "next-intl/server";
import { SessionNavbar } from "@/components/home/header/session-navbar";
import { HomeNeighborhoodChecker } from "@/components/home/hero/home-neighborhood-checker";
import { HeroSection } from "@/components/home/hero/hero-section";
import { SessionCtaLink } from "@/components/home/session-cta-link";
import { TrustBanner } from "@/components/home/trust-banner/trust-banner";
import { ServicesTabs } from "@/components/home/services-tabs/services-tabs";
import { HowItWorks } from "@/components/home/how-it-works/how-it-works";
import { Testimonials } from "@/components/home/testimonials/testimonials";
import { FaqSection } from "@/components/home/faq/faq-section";
import { Footer } from "@/components/home/footer/footer";
import { FAQ_ITEMS_META } from "@/lib/faq-data";
import { constructMetadata } from "@/lib/seo";
import { createFaqJsonLd } from "@/lib/json-ld";
import { DEFAULT_LOCALE, isValidLocale, type AppLocale } from "@/i18n/config";

export async function generateMetadata(): Promise<Metadata> {
  const [rawLocale, t] = await Promise.all([
    getLocale(),
    getTranslations("homeMeta"),
  ]);
  const locale = isValidLocale(rawLocale) ? rawLocale : DEFAULT_LOCALE;
  return constructMetadata({
    title: t("title"),
    description: t("description"),
    path: "/",
    locale,
  });
}

async function getCachedHomeFaqJsonLd(locale: AppLocale) {
  "use cache";
  cacheLife("staticContent");
  const t = await getTranslations({ locale, namespace: "faq" });
  const localizedFaqs = FAQ_ITEMS_META.slice(0, 4).map((meta) => ({
    question: t(`items.${meta.id}.question`),
    answer: t(`items.${meta.id}.answer`),
  }));
  return createFaqJsonLd(localizedFaqs);
}

async function HomeFaqJsonLdInner() {
  const rawLocale = await getLocale();
  const locale = isValidLocale(rawLocale) ? rawLocale : DEFAULT_LOCALE;
  const faqJsonLd = await getCachedHomeFaqJsonLd(locale);

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
    />
  );
}

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground selection:bg-primary-soft selection:text-primary">
      <Suspense fallback={null}>
        <HomeFaqJsonLdInner />
      </Suspense>
      <SessionNavbar />
      <main className="flex-1">
        <HeroSection
          ctaSlot={<SessionCtaLink />}
          neighborhoodSlot={<HomeNeighborhoodChecker />}
        />
        <TrustBanner ctaSlot={<SessionCtaLink />} />
        <ServicesTabs ctaSlot={<SessionCtaLink />} />
        <HowItWorks />
        <Testimonials />
        <FaqSection />
      </main>
      <Footer />
    </div>
  );
}
