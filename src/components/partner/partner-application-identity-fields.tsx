"use client";

import type { FieldErrors, UseFormRegister } from "react-hook-form";
import { Building2, User, Phone, Mail } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { PartnerApplicationInput } from "@/lib/validations/partner-application.schema";

interface PartnerApplicationIdentityFieldsProps {
  register: UseFormRegister<PartnerApplicationInput>;
  errors: FieldErrors<PartnerApplicationInput>;
  disabled?: boolean;
  t: (key: string) => string;
}

export function PartnerApplicationIdentityFields({
  register,
  errors,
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
                maxLength={120}
                placeholder={t("houseNamePlaceholder")}
                disabled={disabled}
                aria-invalid={Boolean(errors.houseName)}
                className="pl-10 text-base sm:text-sm"
                {...register("houseName")}
              />
            </div>
            {errors.houseName?.message && (
              <p role="alert" className="text-xs text-destructive font-medium">
                {errors.houseName.message}
              </p>
            )}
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
                maxLength={120}
                placeholder={t("applicantNamePlaceholder")}
                disabled={disabled}
                aria-invalid={Boolean(errors.contactName)}
                className="pl-10 text-base sm:text-sm"
                {...register("contactName")}
              />
            </div>
            {errors.contactName?.message && (
              <p role="alert" className="text-xs text-destructive font-medium">
                {errors.contactName.message}
              </p>
            )}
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
                type="tel"
                maxLength={24}
                placeholder={t("phonePlaceholder")}
                disabled={disabled}
                aria-invalid={Boolean(errors.phone)}
                className="pl-10 text-base sm:text-sm"
                {...register("phone")}
              />
            </div>
            {errors.phone?.message && (
              <p role="alert" className="text-xs text-destructive font-medium">
                {errors.phone.message}
              </p>
            )}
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
                type="email"
                maxLength={160}
                placeholder={t("emailPlaceholder")}
                disabled={disabled}
                aria-invalid={Boolean(errors.email)}
                className="pl-10 text-base sm:text-sm"
                {...register("email")}
              />
            </div>
            {errors.email?.message && (
              <p role="alert" className="text-xs text-destructive font-medium">
                {errors.email.message}
              </p>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
