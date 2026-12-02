"use client";

import {
  SlidersHorizontal,
  Clock,
  Check,
  MapPin,
  LocateFixed,
  X,
} from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { NEARBY_RADIUS_OPTIONS_KM } from "@/lib/validations/location";
import { pickLocalizedName } from "@/lib/catalog-name";

interface SearchFilterChipsProps {
  openNowOnly: boolean;
  onToggleOpenNow: () => void;
  selectedService: string | null;
  onSelectService: (slug: string | null) => void;
  availableServices: Array<{ slug: string; nameFr: string; nameSw: string }>;
  activeNeighborhood?: { id: string; name: string } | null;
  onClearNeighborhood?: () => void;
  radiusKm?: number | null;
  onSelectRadiusKm?: (radiusKm: number | null) => void;
  onClearRadiusFilter?: () => void;
  onOpenAllFilters: () => void;
  activeFiltersCount: number;
}

export function SearchFilterChips({
  openNowOnly,
  onToggleOpenNow,
  selectedService,
  onSelectService,
  availableServices,
  activeNeighborhood,
  onClearNeighborhood,
  radiusKm,
  onSelectRadiusKm,
  onClearRadiusFilter,
  onOpenAllFilters,
  activeFiltersCount,
}: SearchFilterChipsProps) {
  const t = useTranslations("customerHouses");
  const tMap = useTranslations("mapLocation");
  const locale = useLocale();

  return (
    <>
      {radiusKm !== null && radiusKm !== undefined && (
        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-success/10 text-success border border-success/25 shadow-2xs shrink-0 animate-fade-in">
          <LocateFixed className="size-3.5 shrink-0" aria-hidden="true" />
          {onSelectRadiusKm ? (
            <div className="inline-flex items-center gap-0.5">
              {NEARBY_RADIUS_OPTIONS_KM.map((optKm) => {
                const isActive = radiusKm === optKm;
                return (
                  <button
                    key={optKm}
                    type="button"
                    onClick={() => onSelectRadiusKm(optKm)}
                    className={`px-2 py-0.5 rounded-full text-[11px] font-bold transition cursor-pointer ${
                      isActive
                        ? "bg-success text-white shadow-2xs"
                        : "text-success hover:bg-success/15"
                    }`}
                  >
                    {optKm} km
                  </button>
                );
              })}
            </div>
          ) : (
            <span>{tMap("nearbyRadiusChip", { radiusKm })}</span>
          )}
          {onClearRadiusFilter && (
            <button
              type="button"
              onClick={onClearRadiusFilter}
              className="size-5 rounded-full hover:bg-success/15 flex items-center justify-center transition cursor-pointer"
              aria-label={tMap("clearRadiusFilter")}
              title={tMap("clearRadiusFilter")}
            >
              <X className="size-3" aria-hidden="true" />
            </button>
          )}
        </div>
      )}

      {activeNeighborhood && (
        <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold bg-primary/10 text-primary border border-primary/20 shadow-2xs shrink-0 animate-fade-in">
          <MapPin className="size-3.5 text-primary shrink-0" aria-hidden="true" />
          <span className="truncate max-w-[140px] sm:max-w-[200px]">
            {activeNeighborhood.name}
          </span>
          {onClearNeighborhood && (
            <button
              type="button"
              onClick={onClearNeighborhood}
              className="size-5 rounded-full hover:bg-primary/20 flex items-center justify-center transition cursor-pointer text-primary"
              aria-label={t("clearNeighborhoodFilter")}
              title={t("clearNeighborhoodFilter")}
            >
              <X className="size-3" aria-hidden="true" />
            </button>
          )}
        </div>
      )}

      <div className="hidden sm:flex items-center gap-1.5 overflow-x-auto py-0.5">
        <button
          type="button"
          onClick={() => onSelectService(null)}
          className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition cursor-pointer press ${
            selectedService === null
              ? "bg-foreground text-background border-foreground shadow-2xs"
              : "bg-card text-muted-foreground border-border hover:border-border-strong hover:text-foreground"
          }`}
        >
          {t("allServicesTab")}
        </button>
        {availableServices.map((svc) => {
          const isSelected = selectedService === svc.slug;
          return (
            <button
              key={svc.slug}
              type="button"
              onClick={() => onSelectService(isSelected ? null : svc.slug)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition cursor-pointer press ${
                isSelected
                  ? "bg-primary text-primary-foreground border-primary shadow-2xs"
                  : "bg-card text-muted-foreground border-border hover:border-border-strong hover:text-foreground"
              }`}
            >
              {pickLocalizedName(svc, locale)}
            </button>
          );
        })}
      </div>

      <button
        type="button"
        onClick={onToggleOpenNow}
        aria-pressed={openNowOnly}
        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border transition cursor-pointer press ${
          openNowOnly
            ? "bg-success text-white border-success shadow-2xs"
            : "bg-card text-foreground border-border hover:border-border-strong"
        }`}
      >
        {openNowOnly ? (
          <Check className="size-3.5" aria-hidden="true" />
        ) : (
          <Clock className="size-3.5 text-muted-foreground" aria-hidden="true" />
        )}
        <span>{t("filterOpenNow")}</span>
      </button>

      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={onOpenAllFilters}
        className="rounded-full text-xs h-9 px-3.5 font-semibold gap-1.5 press"
      >
        <SlidersHorizontal className="size-3.5" aria-hidden="true" />
        <span>{t("allFilters")}</span>
        {activeFiltersCount > 0 && (
          <span className="size-4.5 rounded-full bg-primary text-primary-foreground text-[10px] flex items-center justify-center font-bold">
            {activeFiltersCount}
          </span>
        )}
      </Button>
    </>
  );
}
