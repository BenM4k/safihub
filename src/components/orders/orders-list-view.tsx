"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { ShoppingBag, ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { OrderListCard } from "./orders-list-card";
import type { OrderListItemRecord } from "@/dal";
import { ACTIVE_ORDER_STATUSES } from "@/services/order/transition-table";
import type { OrderStatus } from "@/services/db/schema";

const PAGE_SIZE = 5;

interface OrdersListViewProps {
  orders: OrderListItemRecord[];
  initialTab?: "active" | "past";
}

export function OrdersListView({
  orders,
  initialTab = "active",
}: OrdersListViewProps) {
  const t = useTranslations("orders");
  const [activeTab, setActiveTab] = useState<"active" | "past">(initialTab);
  const [currentPage, setCurrentPage] = useState(1);

  const activeOrders = useMemo(
    () =>
      orders.filter((o) =>
        ACTIVE_ORDER_STATUSES.includes(o.status as OrderStatus)
      ),
    [orders]
  );

  const pastOrders = useMemo(
    () =>
      orders.filter(
        (o) => !ACTIVE_ORDER_STATUSES.includes(o.status as OrderStatus)
      ),
    [orders]
  );

  const displayedList = activeTab === "active" ? activeOrders : pastOrders;
  const totalPages = Math.ceil(displayedList.length / PAGE_SIZE) || 1;
  const safePage = Math.min(currentPage, totalPages);

  const paginatedOrders = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return displayedList.slice(start, start + PAGE_SIZE);
  }, [displayedList, safePage]);

  const handleTabChange = (value: string) => {
    if (value === "active" || value === "past") {
      setActiveTab(value);
      setCurrentPage(1);
    }
  };

  if (orders.length === 0) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center min-h-[calc(100dvh-18rem)] py-12 px-4 text-center animate-enter">
        <div className="p-8 sm:p-12 text-center bg-card rounded-3xl border border-border shadow-xs max-w-md w-full flex flex-col items-center">
          <div className="size-16 sm:size-20 rounded-3xl bg-primary/10 text-primary flex items-center justify-center mb-5 shadow-2xs">
            <ShoppingBag className="size-8 sm:size-10" aria-hidden="true" />
          </div>
          <h2 className="text-xl sm:text-2xl font-black text-heading mb-2">
            {t("emptyActive")}
          </h2>
          <p className="text-xs sm:text-sm text-muted-foreground mb-6 max-w-xs leading-relaxed">
            {t("empty")}
          </p>
          <Button
            asChild
            variant="primary"
            size="lg"
            className="min-h-11 rounded-xl font-bold shadow-sm w-full sm:w-auto px-6 gap-2 press"
          >
            <Link href="/houses">
              <span>{t("discoverHouses")}</span>
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 flex-1 flex flex-col">
      <Tabs value={activeTab} onValueChange={handleTabChange}>
        <TabsList className="h-auto p-1 rounded-xl bg-muted border border-border">
          <TabsTrigger
            value="active"
            className="min-h-10 px-4 py-2 rounded-lg text-xs sm:text-sm font-bold cursor-pointer"
          >
            {t("activeTab", { count: activeOrders.length })}
          </TabsTrigger>
          <TabsTrigger
            value="past"
            className="min-h-10 px-4 py-2 rounded-lg text-xs sm:text-sm font-bold cursor-pointer"
          >
            {t("pastTab", { count: pastOrders.length })}
          </TabsTrigger>
        </TabsList>
      </Tabs>

      {displayedList.length === 0 ? (
        <div className="p-12 sm:p-16 text-center bg-card rounded-3xl border border-border shadow-xs flex flex-col items-center justify-center min-h-[280px]">
          <div className="size-14 rounded-2xl bg-muted text-muted-foreground flex items-center justify-center mb-3">
            <ShoppingBag className="size-7" aria-hidden="true" />
          </div>
          <p className="text-sm font-semibold text-muted-foreground">
            {activeTab === "active" ? t("emptyActive") : t("emptyPast")}
          </p>
        </div>
      ) : (
        <div className="space-y-3.5">
          {paginatedOrders.map((order) => (
            <OrderListCard
              key={order.id}
              order={order}
              isPast={activeTab === "past"}
            />
          ))}
        </div>
      )}

      {totalPages > 1 && (
        <div className="flex items-center justify-between pt-4 border-t border-border">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
            disabled={safePage === 1}
            className="min-h-11 gap-1.5 text-xs font-semibold press"
          >
            <ChevronLeft className="size-4" aria-hidden="true" />
            <span>{t("previousPage")}</span>
          </Button>

          <span className="text-xs font-medium text-muted-foreground">
            {t("pageIndicator", { page: safePage, total: totalPages })}
          </span>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
            disabled={safePage === totalPages}
            className="min-h-11 gap-1.5 text-xs font-semibold press"
          >
            <span>{t("nextPage")}</span>
            <ChevronRight className="size-4" aria-hidden="true" />
          </Button>
        </div>
      )}
    </div>
  );
}
