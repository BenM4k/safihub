"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, ShoppingBag, Sparkles, X } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { SAMPLE_COLLECTIONS, SAMPLE_PRODUCTS } from "@/lib/sample-data";
import { CatalogueCard } from "./catalogue-card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { formatCdf } from "@/lib/format/locale-format";

export function CatalogueShowcase() {
  const t = useTranslations("catalogue");
  const locale = useLocale();
  const [activeCategory, setActiveCategory] = useState<string>("all");
  const [selectedIds, setSelectedIds] = useState<Set<string>>(
    new Set(["prod-1", "prod-2"])
  );

  const toggleProduct = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const clearSelection = () => {
    setSelectedIds(new Set());
  };

  const filteredProducts =
    activeCategory === "all"
      ? SAMPLE_PRODUCTS
      : SAMPLE_PRODUCTS.filter((p) => p.category === activeCategory);

  const selectedProducts = SAMPLE_PRODUCTS.filter((p) => selectedIds.has(p.id));
  const totalCdf = selectedProducts.reduce((sum, p) => sum + p.priceCdf, 0);
  const totalUsd = selectedProducts.reduce((sum, p) => sum + p.priceUsd, 0);

  return (
    <div className="space-y-8">
      <Tabs
        value={activeCategory}
        onValueChange={setActiveCategory}
        className="w-full"
      >
        <TabsList className="h-auto flex flex-wrap items-center justify-center gap-2 bg-transparent p-0 pb-2 w-full">
          {SAMPLE_COLLECTIONS.map((col) => (
            <TabsTrigger
              key={col.id}
              value={col.id}
              className="h-auto min-h-11 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all border border-border bg-card text-muted-foreground hover:border-heading/40 hover:text-heading data-selected:bg-heading data-selected:text-background data-selected:border-heading dark:data-selected:bg-primary dark:data-selected:text-primary-foreground dark:data-selected:border-primary shadow-none after:hidden press"
            >
              <span>{t(`collections.${col.id}` as Parameters<typeof t>[0])}</span>
              <span className="ml-1.5 opacity-60 text-xs">({col.count})</span>
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {filteredProducts.map((product) => (
          <CatalogueCard
            key={product.id}
            product={product}
            isSelected={selectedIds.has(product.id)}
            onToggle={toggleProduct}
          />
        ))}
      </div>

      {selectedIds.size > 0 && (
        <div className="sticky bottom-6 z-30 card shadow-lift bg-card/95 backdrop-blur-md border border-primary/30 p-4 sm:p-5 flex flex-col sm:flex-row items-center justify-between gap-4 max-w-4xl mx-auto animate-fade-up">
          <div className="flex items-center gap-3">
            <div className="size-11 rounded-xl bg-primary text-primary-foreground flex items-center justify-center shrink-0">
              <ShoppingBag className="size-5" aria-hidden="true" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-heading text-sm sm:text-base">
                  {t("selectedItemsCount", { count: selectedIds.size })}
                </span>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={clearSelection}
                  className="min-h-11 px-2 text-xs text-muted-foreground hover:text-destructive gap-1 press"
                >
                  <X className="size-3" aria-hidden="true" />
                  {t("clearSelection")}
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">
                {t("estimatedTotalLabel")}{" "}
                <strong className="text-primary font-bold tabular-nums text-sm">
                  {formatCdf(totalCdf, locale)}
                </strong>{" "}
                (≈ {totalUsd.toFixed(2)} USD)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <Button
              asChild
              variant="primary"
              size="lg"
              className="w-full sm:w-auto min-h-11 group press"
            >
              <Link href="/houses">
                <Sparkles className="size-4" aria-hidden="true" />
                <span>{t("confirmOrder")}</span>
                <ArrowRight
                  className="size-4 transition-transform group-hover:translate-x-1"
                  aria-hidden="true"
                />
              </Link>
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
