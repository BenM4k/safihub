"use client";

import type { FieldErrors, UseFormRegister } from "react-hook-form";
import { MapPin, Navigation, Droplets, Zap, FileText } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { PartnerApplicationInput } from "@/lib/validations/partner-application.schema";

interface PartnerApplicationOperationsFieldsProps {
  neighborhoods: { id: string; name: string }[];
  selectedNeighborhoodId: string;
  onSelectNeighborhoodId: (id: string) => void;
  register: UseFormRegister<PartnerApplicationInput>;
  errors: FieldErrors<PartnerApplicationInput>;
  disabled?: boolean;
  t: (key: string) => string;
}

export function PartnerApplicationOperationsFields({
  neighborhoods,
  selectedNeighborhoodId,
  onSelectNeighborhoodId,
  register,
  errors,
  disabled,
  t,
}: PartnerApplicationOperationsFieldsProps) {
  return (
    <>
      <div className="border-t border-border/70 pt-5 flex flex-col gap-4">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">
          <MapPin className="size-3.5 text-primary" aria-hidden="true" />
          <span>{t("sectionLocation")}</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
          <div className="flex flex-col gap-1.5">
            <Label
              htmlFor="partner-neighborhood-select"
              className="text-xs sm:text-sm font-medium text-heading"
            >
              {t("neighborhoodLabel")}
            </Label>
            <Select
              value={selectedNeighborhoodId}
              onValueChange={onSelectNeighborhoodId}
              disabled={disabled}
            >
              <SelectTrigger
                id="partner-neighborhood-select"
                aria-invalid={Boolean(errors.neighborhoodId)}
                className="w-full min-h-11 text-base sm:text-sm"
              >
                <SelectValue placeholder={t("selectNeighborhood")} />
              </SelectTrigger>
              <SelectContent>
                {neighborhoods.map((n) => (
                  <SelectItem key={n.id} value={n.id}>
                    {n.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.neighborhoodId?.message && (
              <p role="alert" className="text-xs text-destructive font-medium">
                {errors.neighborhoodId.message}
              </p>
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            <Label
              htmlFor="neighborhoodText"
              className="text-xs sm:text-sm font-medium text-heading"
            >
              {t("addressLabel")}
            </Label>
            <div className="relative flex items-center">
              <Navigation
                className="pointer-events-none absolute left-3.5 size-4 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                id="neighborhoodText"
                maxLength={120}
                placeholder={t("addressPlaceholder")}
                disabled={disabled}
                aria-invalid={Boolean(errors.neighborhoodText)}
                className="pl-10 text-base sm:text-sm"
                {...register("neighborhoodText")}
              />
            </div>
            {errors.neighborhoodText?.message && (
              <p role="alert" className="text-xs text-destructive font-medium">
                {errors.neighborhoodText.message}
              </p>
            )}
          </div>
        </div>
      </div>

      <div className="border-t border-border/70 pt-5 flex flex-col gap-4">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">
          <Zap className="size-3.5 text-primary" aria-hidden="true" />
          <span>{t("sectionContinuity")}</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
          <div className="flex flex-col gap-1.5">
            <Label
              htmlFor="servicesNote"
              className="text-xs sm:text-sm font-medium text-heading"
            >
              {t("waterSupplyLabel")}
            </Label>
            <div className="relative flex items-center">
              <Droplets
                className="pointer-events-none absolute left-3.5 size-4 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                id="servicesNote"
                maxLength={300}
                placeholder={t("waterSupplyPlaceholder")}
                disabled={disabled}
                className="pl-10 text-base sm:text-sm"
                {...register("servicesNote")}
              />
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <Label
              htmlFor="hoursNote"
              className="text-xs sm:text-sm font-medium text-heading"
            >
              {t("electricitySupplyLabel")}
            </Label>
            <div className="relative flex items-center">
              <Zap
                className="pointer-events-none absolute left-3.5 size-4 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                id="hoursNote"
                maxLength={200}
                placeholder={t("electricitySupplyPlaceholder")}
                disabled={disabled}
                className="pl-10 text-base sm:text-sm"
                {...register("hoursNote")}
              />
            </div>
          </div>
        </div>
      </div>

      <div className="border-t border-border/70 pt-5 flex flex-col gap-1.5">
        <Label
          htmlFor="message"
          className="text-xs sm:text-sm font-medium text-heading"
        >
          {t("notesLabel")}
        </Label>
        <div className="relative flex">
          <FileText
            className="pointer-events-none absolute left-3.5 top-3.5 size-4 text-muted-foreground"
            aria-hidden="true"
          />
          <Textarea
            id="message"
            rows={3}
            maxLength={1000}
            placeholder={t("notesPlaceholder")}
            disabled={disabled}
            className="pl-10 resize-none text-base sm:text-sm"
            {...register("message")}
          />
        </div>
      </div>
    </>
  );
}
