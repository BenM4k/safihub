"use client";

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

interface PartnerApplicationOperationsFieldsProps {
  neighborhoods: { id: string; name: string }[];
  selectedNeighborhoodId: string;
  onSelectNeighborhoodId: (id: string) => void;
  disabled?: boolean;
  t: (key: string) => string;
}

export function PartnerApplicationOperationsFields({
  neighborhoods,
  selectedNeighborhoodId,
  onSelectNeighborhoodId,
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
            <input
              type="hidden"
              name="neighborhoodId"
              value={selectedNeighborhoodId}
            />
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
                name="neighborhoodText"
                maxLength={120}
                placeholder={t("addressPlaceholder")}
                disabled={disabled}
                className="pl-10 text-base sm:text-sm"
              />
            </div>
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
                name="servicesNote"
                maxLength={300}
                placeholder={t("waterSupplyPlaceholder")}
                disabled={disabled}
                className="pl-10 text-base sm:text-sm"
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
                name="hoursNote"
                maxLength={200}
                placeholder={t("electricitySupplyPlaceholder")}
                disabled={disabled}
                className="pl-10 text-base sm:text-sm"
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
            name="message"
            rows={3}
            maxLength={1000}
            placeholder={t("notesPlaceholder")}
            disabled={disabled}
            className="pl-10 resize-none text-base sm:text-sm"
          />
        </div>
      </div>
    </>
  );
}
