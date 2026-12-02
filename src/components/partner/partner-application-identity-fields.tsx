"use client";

import { Building2, User, Phone, Mail } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface PartnerApplicationIdentityFieldsProps {
  disabled?: boolean;
  t: (key: string) => string;
}

export function PartnerApplicationIdentityFields({
  disabled,
  t,
}: PartnerApplicationIdentityFieldsProps) {
  return (
    <>
      <div className="flex flex-col gap-4">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">
          <Building2 className="size-3.5 text-primary" aria-hidden="true" />
          <span>{t("sectionEstablishment")}</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
          <div className="flex flex-col gap-1.5">
            <Label
              htmlFor="houseName"
              className="text-xs sm:text-sm font-medium text-heading"
            >
              {t("houseNameLabel")} <span className="text-primary font-bold">*</span>
            </Label>
            <div className="relative flex items-center">
              <Building2
                className="pointer-events-none absolute left-3.5 size-4 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                id="houseName"
                name="houseName"
                required
                maxLength={120}
                placeholder={t("houseNamePlaceholder")}
                disabled={disabled}
                className="pl-10 text-base sm:text-sm"
              />
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <Label
              htmlFor="contactName"
              className="text-xs sm:text-sm font-medium text-heading"
            >
              {t("applicantNameLabel")}{" "}
              <span className="text-primary font-bold">*</span>
            </Label>
            <div className="relative flex items-center">
              <User
                className="pointer-events-none absolute left-3.5 size-4 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                id="contactName"
                name="contactName"
                required
                maxLength={120}
                placeholder={t("applicantNamePlaceholder")}
                disabled={disabled}
                className="pl-10 text-base sm:text-sm"
              />
            </div>
          </div>
        </div>
      </div>

      <div className="border-t border-border/70 pt-5 flex flex-col gap-4">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">
          <Phone className="size-3.5 text-primary" aria-hidden="true" />
          <span>{t("sectionDirectContact")}</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between min-h-5">
              <Label
                htmlFor="phone"
                className="text-xs sm:text-sm font-medium text-heading"
              >
                {t("phoneLabel")} <span className="text-primary font-bold">*</span>
              </Label>
              <span className="text-[11px] text-muted-foreground">
                {t("phoneOperatorsHint")}
              </span>
            </div>
            <div className="relative flex items-center">
              <Phone
                className="pointer-events-none absolute left-3.5 size-4 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                id="phone"
                name="phone"
                type="tel"
                required
                maxLength={24}
                placeholder={t("phonePlaceholder")}
                disabled={disabled}
                className="pl-10 text-base sm:text-sm"
              />
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between min-h-5">
              <Label
                htmlFor="email"
                className="text-xs sm:text-sm font-medium text-heading"
              >
                {t("emailLabel")} <span className="text-primary font-bold">*</span>
              </Label>
            </div>
            <div className="relative flex items-center">
              <Mail
                className="pointer-events-none absolute left-3.5 size-4 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                id="email"
                name="email"
                type="email"
                required
                maxLength={160}
                placeholder={t("emailPlaceholder")}
                disabled={disabled}
                className="pl-10 text-base sm:text-sm"
              />
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
