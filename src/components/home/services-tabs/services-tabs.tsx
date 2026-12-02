"use client";

import { useState, type ReactNode } from "react";
import Image from "next/image";
import { Shirt } from "lucide-react";
import { useTranslations } from "next-intl";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import { SERVICE_TABS } from "./services-tabs-data";
import { getRoleCta } from "@/lib/role-cta";
import type { AuthenticatedUser } from "@/services/auth/guards";
import { RoleCtaLink } from "../role-cta-link";

interface ServicesTabsProps {
  user?: AuthenticatedUser | null;
  ctaSlot?: ReactNode;
}

export function ServicesTabs({ user, ctaSlot }: ServicesTabsProps = {}) {
  const [activeTabId, setActiveTabId] = useState("daily");
  const activeTab =
    SERVICE_TABS.find((tab) => tab.id === activeTabId) ?? SERVICE_TABS[0];
  const t = useTranslations("services");
  const cta = getRoleCta(user);

  const tabBullets = [
    t(`tabs.${activeTab.id}.bullet1`),
    t(`tabs.${activeTab.id}.bullet2`),
    t(`tabs.${activeTab.id}.bullet3`),
  ];

  return (
    <section
      id="services"
      className="min-h-screen flex flex-col justify-center py-16 md:py-24 border-t border-border bg-background overflow-hidden"
    >
      <div className="container-page flex flex-col items-center">
        <h2 className="text-3xl sm:text-4xl lg:text-[2.75rem] font-bold text-heading text-center mb-8 tracking-tight">
          {t("sectionTitle")}
        </h2>

        <Tabs
          value={activeTabId}
          onValueChange={(val: string) => setActiveTabId(val)}
          className="w-full flex flex-col items-center"
        >
          <TabsList className="h-auto flex flex-wrap items-center justify-center border border-border rounded-full p-1.5 mb-14 sm:mb-18 bg-card shadow-xs max-w-4xl">
            {SERVICE_TABS.map((tab) => (
              <TabsTrigger
                key={tab.id}
                value={tab.id}
                className="h-auto min-h-11 border-0 shadow-none after:hidden px-4 sm:px-6 py-2.5 rounded-full text-xs sm:text-sm font-semibold transition-all cursor-pointer text-muted-foreground hover:text-heading data-selected:bg-heading data-selected:text-background dark:data-selected:bg-primary dark:data-selected:text-primary-foreground data-selected:shadow-xs press"
              >
                {t(`tabs.${tab.id}.name`)}
              </TabsTrigger>
            ))}
          </TabsList>

          <TabsContent
            key={activeTab.id}
            value={activeTab.id}
            className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-center w-full max-w-6xl animate-fade-in"
          >
            <div className="lg:col-span-6 stack gap-5 text-left">
              <h3 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-heading">
                {t(`tabs.${activeTab.id}.title`)}
              </h3>

              <p className="text-sm sm:text-base text-muted-foreground leading-relaxed max-w-xl">
                {t(`tabs.${activeTab.id}.description`)}
              </p>

              <ul className="space-y-2.5 text-sm text-heading font-medium">
                {tabBullets.map((bullet, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="text-primary font-bold">•</span>
                    <span>{bullet}</span>
                  </li>
                ))}
              </ul>

              <div className="pt-3">
                {ctaSlot ?? (
                  <RoleCtaLink roleKey={cta.roleKey} href={cta.href} />
                )}
              </div>
            </div>

            <div className="lg:col-span-6 flex justify-center lg:justify-end">
              <div className="relative w-full max-w-xl aspect-4/3 flex items-center justify-end">
                <div
                  className={`absolute inset-0 rounded-4xl ${activeTab.bgTint} transition-colors duration-300 p-4`}
                >
                  <div className="size-8 rounded-lg bg-card/80 border border-border/60 flex items-center justify-center text-primary">
                    <Shirt className="size-4" aria-hidden="true" />
                  </div>
                </div>

                <div className="relative w-[85%] h-[90%] rounded-2xl overflow-hidden shadow-md border border-border z-10 mr-[-2%]">
                  <Image
                    src={activeTab.imageUrl}
                    alt={t(`tabs.${activeTab.id}.title`)}
                    fill
                    sizes="(max-width: 640px) 90vw, (max-width: 1024px) 500px, 450px"
                    className="object-cover"
                  />
                </div>
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </section>
  );
}
