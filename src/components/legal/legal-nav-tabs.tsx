import Link from "next/link";
import { Camera, FileText, Lock, ShieldCheck } from "lucide-react";
import { useTranslations } from "next-intl";

interface LegalNavTabsProps {
  activeTab: "terms" | "privacy" | "security" | "consent";
}

export function LegalNavTabs({ activeTab }: LegalNavTabsProps) {
  const t = useTranslations("legal");

  const tabs = [
    {
      id: "terms",
      label: t("tabs.terms"),
      href: "/terms",
      icon: FileText,
    },
    {
      id: "privacy",
      label: t("tabs.privacy"),
      href: "/privacy",
      icon: Lock,
    },
    {
      id: "security",
      label: t("tabs.security"),
      href: "/security",
      icon: ShieldCheck,
    },
    {
      id: "consent",
      label: t("tabs.consent"),
      href: "/consent",
      icon: Camera,
    },
  ] as const;

  return (
    <nav
      aria-label={t("navAria")}
      className="inline-flex flex-wrap items-center justify-center p-1.5 rounded-full bg-muted border border-border shadow-2xs gap-1"
    >
      {tabs.map((tab) => {
        const Icon = tab.icon;
        const isActive = activeTab === tab.id;

        return (
          <Link
            key={tab.id}
            href={tab.href}
            aria-current={isActive ? "page" : undefined}
            className={`min-h-11 inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs sm:text-sm font-semibold transition-all press ${
              isActive
                ? "bg-heading text-background dark:bg-primary dark:text-primary-foreground shadow-xs"
                : "text-muted-foreground hover:text-heading hover:bg-card"
            }`}
          >
            <Icon className="size-3.5 sm:size-4 shrink-0" aria-hidden="true" />
            <span>{tab.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
