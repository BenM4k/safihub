import { Suspense } from "react";
import type { Metadata } from "next";
import { cacheLife } from "next/cache";
import { getLocale, getTranslations } from "next-intl/server";
import { SessionNavbar } from "@/components/home/header/session-navbar";
import { Footer } from "@/components/home/footer/footer";
import { FaqContactBanner } from "@/components/home/faq/faq-contact-banner";
import { FaqPageHero } from "@/components/faq/faq-page-hero";
import { FaqPageSkeleton } from "@/components/faq/faq-page-skeleton";
import {
  FaqExplorer,
  type FaqCategoryOption,
} from "@/components/faq/faq-explorer";
import { FaqQuickLinks } from "@/components/faq/faq-quick-links";
import {
  FAQ_CATEGORIES,
  FAQ_ITEMS_META,
  type LocalizedFaqItem,
} from "@/lib/faq-data";
import { constructMetadata } from "@/lib/seo";
import { createBreadcrumbJsonLd, createFaqJsonLd } from "@/lib/json-ld";
import { DEFAULT_LOCALE, isValidLocale, type AppLocale } from "@/i18n/config";

export async function generateMetadata(): Promise<Metadata> {
  const [rawLocale, t] = await Promise.all([
    getLocale(),
    getTranslations("faq"),
  ]);
  const locale = isValidLocale(rawLocale) ? rawLocale : DEFAULT_LOCALE;
  return constructMetadata({
    title: t("metaTitle"),
    description: t("metaDescription"),
    path: "/faq",
    locale,
  });
}

async function getCachedFaqPageData(locale: AppLocale) {
  "use cache";
  cacheLife("staticContent");
  const t = await getTranslations({ locale, namespace: "faq" });

  const items: LocalizedFaqItem[] = FAQ_ITEMS_META.map((meta) => ({
    id: meta.id,
    category: meta.category,
    categoryLabel: t(`categories.${meta.category}`),
    question: t(`items.${meta.id}.question`),
    answer: t(`items.${meta.id}.answer`),
    links: meta.links?.map((link) => ({
      label: t(`links.${link.key}`),
      href: link.href,
    })),
  }));

  const categories: FaqCategoryOption[] = FAQ_CATEGORIES.map((id) => ({
    id,
    label: t(`categories.${id}`),
    count:
      id === "all"
        ? items.length
        : items.filter((item) => item.category === id).length,
  }));

  const faqJsonLd = createFaqJsonLd(items);
  const breadcrumbsJsonLd = createBreadcrumbJsonLd([
    { name: t("page.breadcrumbHome"), path: "/" },
    { name: t("page.breadcrumbFaq"), path: "/faq" },
  ]);

  return {
    items,
    categories,
    faqJsonLd,
    breadcrumbsJsonLd,
    badge: t("page.badge"),
    breadcrumbHome: t("page.breadcrumbHome"),
    breadcrumbFaq: t("page.breadcrumbFaq"),
    title: t("title"),
    subtitle: t("subtitle"),
    quickLinksTitle: t("page.quickLinksTitle"),
    quickLinks: [
      {
        href: "/houses",
        title: t("page.quickLinkHousesTitle"),
        description: t("page.quickLinkHousesDesc"),
        icon: "houses" as const,
      },
      {
        href: "/coverage",
        title: t("page.quickLinkCoverageTitle"),
        description: t("page.quickLinkCoverageDesc"),
        icon: "coverage" as const,
      },
      {
        href: "/track",
        title: t("page.quickLinkTrackTitle"),
        description: t("page.quickLinkTrackDesc"),
        icon: "track" as const,
      },
    ],
  };
}

async function FaqPageContent() {
  const rawLocale = await getLocale();
  const locale = isValidLocale(rawLocale) ? rawLocale : DEFAULT_LOCALE;
  const data = await getCachedFaqPageData(locale);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(data.breadcrumbsJsonLd),
        }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(data.faqJsonLd) }}
      />
      <div className="container-page flex flex-col items-center animate-enter">
        <FaqPageHero
          badge={data.badge}
          breadcrumbHome={data.breadcrumbHome}
          breadcrumbFaq={data.breadcrumbFaq}
          title={data.title}
          subtitle={data.subtitle}
        />
        <FaqExplorer items={data.items} categories={data.categories} />
        <FaqQuickLinks
          title={data.quickLinksTitle}
          links={data.quickLinks}
        />
        <FaqContactBanner />
      </div>
    </>
  );
}

export default function FaqPage() {
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground selection:bg-primary-soft selection:text-primary">
      <SessionNavbar variant="solid" />
      <main className="flex-1 py-14 sm:py-20">
        <Suspense fallback={<FaqPageSkeleton />}>
          <FaqPageContent />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}
