"use client";

import Image from "next/image";
import { Check, Clock, Plus } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import type { ProductItem } from "@/lib/sample-data";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { formatCdf } from "@/lib/format/locale-format";

interface CatalogueCardProps {
  product: ProductItem;
  isSelected: boolean;
  onToggle: (id: string) => void;
}

export function CatalogueCard({
  product,
  isSelected,
  onToggle,
}: CatalogueCardProps) {
  const t = useTranslations("catalogue");
  const locale = useLocale();

  return (
    <div
      className={`card card-interactive hover-lift bg-card border transition-all flex flex-col justify-between overflow-hidden group ${
        isSelected
          ? "border-primary ring-2 ring-primary/20 shadow-card"
          : "border-border hover:border-border-strong"
      }`}
    >
      <div>
        <div className="relative aspect-[16/10] w-full overflow-hidden rounded-xl bg-muted border border-border/40 mb-4">
          <Image
            src={product.imageUrl}
            alt={product.name}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
            className="object-cover transition-transform duration-500 group-hover:scale-105"
          />

          {product.tag && (
            <Badge
              variant="secondary"
              className="absolute top-2.5 left-2.5 text-[11px] font-semibold bg-heading/85 dark:bg-card/90 text-background dark:text-foreground border border-border/40 backdrop-blur-xs shadow-soft"
            >
              {product.tag}
            </Badge>
          )}

          <Badge
            variant="outline"
            className="absolute bottom-2.5 right-2.5 flex items-center gap-1 bg-card/90 backdrop-blur-sm text-heading text-[11px] font-bold border-border shadow-soft"
          >
            <Clock className="size-3 text-primary" aria-hidden="true" />
            <span>{product.turnaroundHours}h</span>
          </Badge>
        </div>

        <div className="stack gap-1.5 mb-3">
          <div className="flex items-center justify-between gap-2">
            <h4 className="text-base font-bold text-heading leading-tight group-hover:text-primary transition-colors">
              {product.name}
            </h4>
          </div>
          <p className="text-[11px] font-semibold text-primary">
            {t("fabricLabel", {
              fabric: t(`fabrics.${product.fabricKey}`),
            })}
          </p>
          <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
            {product.description}
          </p>
        </div>
      </div>

      <div className="pt-3 border-t border-border flex items-center justify-between gap-2">
        <div className="flex flex-col">
          <span className="text-base font-extrabold text-heading tabular-nums">
            {formatCdf(product.priceCdf, locale)}
          </span>
          <span className="text-[11px] text-muted-foreground font-medium">
            ≈ {product.priceUsd.toFixed(2)} USD
          </span>
        </div>

        <Button
          type="button"
          size="sm"
          variant={isSelected ? "secondary" : "outline"}
          onClick={() => onToggle(product.id)}
          className={`min-h-11 px-3 text-xs font-bold transition-all press ${
            !isSelected
              ? "hover:bg-primary hover:text-primary-foreground hover:border-primary"
              : ""
          }`}
          aria-label={isSelected ? t("removeAria") : t("addAria")}
        >
          {isSelected ? (
            <>
              <Check className="size-3.5 animate-in scale-in duration-150" aria-hidden="true" />
              <span>{t("selectedButton")}</span>
            </>
          ) : (
            <>
              <Plus className="size-3.5" aria-hidden="true" />
              <span>{t("addButton")}</span>
            </>
          )}
        </Button>
      </div>
    </div>
  );
}
