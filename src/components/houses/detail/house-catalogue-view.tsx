"use client";

import { type ReactNode } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useCartHydrated } from "@/lib/stores/use-cart-hydrated";
import { pickLocalizedName } from "@/lib/catalog-name";
import { PressingBanner } from "./pressing-banner";
import { PressingIdentityHeader } from "./pressing-identity-header";
import { PressingGallery } from "./pressing-gallery";
import { PressingCategoryNav } from "./pressing-category-nav";
import { PressingArticleCard } from "./pressing-article-card";
import { PressingDecisionCard } from "./pressing-decision-card";
import { PressingDeliverySelector } from "./pressing-delivery-selector";
import { PressingPracticalInfo } from "./pressing-practical-info";
import { PressingReviewsSection } from "./pressing-reviews-section";
import { PressingMobileCartBar } from "./pressing-mobile-cart-bar";
import { PressingCartTransferBanner } from "./pressing-cart-transfer-banner";
import { HouseExclusionsBanner } from "./house-exclusions-banner";
import { usePressingArticles } from "./use-pressing-articles";
import { usePressingCartSubtotal } from "./use-pressing-cart-subtotal";
import { useHouseCatalogue } from "./use-house-catalogue";
import type { CustomerHouseDetailData, NeighborhoodRecord } from "@/dal";
import type { HouseReviewItem, HouseReviewStatsData } from "@/dal/review.dal";

const SwitchHouseDialog = dynamic(
  () =>
    import("@/components/cart/switch-house-dialog").then(
      (m) => m.SwitchHouseDialog
    ),
  { ssr: false }
);

interface HouseCatalogueViewProps {
  data: CustomerHouseDetailData;
  initialReviews: HouseReviewItem[];
  stats: HouseReviewStatsData;
  eligibleOrders?: Array<{ id: string; createdAt: Date }>;
  neighborhoods: NeighborhoodRecord[];
  zoneFees: Record<string, number>;
  usdExchangeRate?: number | null;
  isAuthenticated?: boolean;
  reviewActionSlot?: ReactNode;
}

export function HouseCatalogueView({
  data,
  initialReviews,
  stats,
  eligibleOrders = [],
  neighborhoods,
  zoneFees,
  usdExchangeRate,
  isAuthenticated = false,
  reviewActionSlot,
}: HouseCatalogueViewProps) {
  const router = useRouter();
  const cart = useCartHydrated();
  const t = useTranslations("customerHouses");
  const locale = useLocale();

  const { activeSubtotal, totalItemsCount, getQuantityInCart } =
    usePressingCartSubtotal(data.house.id, cart);

  const {
    activeCategory,
    setActiveCategory,
    activeServiceSlug,
    setActiveServiceSlug,
    activeFabricId,
    setActiveFabricId,
    searchQuery,
    setSearchQuery,
    categoriesWithCounts,
    uniqueFabrics,
    filteredArticles,
  } = usePressingArticles(data.items, locale);

  const { neighborhoodOptions, selectedNeighborhood, handleUpdateQuantity } =
    useHouseCatalogue(
      data.house.id,
      data.house.name,
      neighborhoods,
      zoneFees,
      data.house.coveredNeighborhoodIds,
      cart
    );

  const isHouseAvailable = !data.house.isPaused;
  const handleProceedOrder = () => router.push("/checkout");

  return (
    <div className="min-h-screen bg-background pb-28">
      {cart.showSwitchModal && <SwitchHouseDialog />}
      <PressingBanner
        name={data.house.name}
        coverImageUrl={data.house.coverImageUrl}
        logoUrl={data.house.logoUrl}
      />
      <PressingIdentityHeader house={data.house} />
      <PressingGallery
        photos={data.house.galleryImages || []}
        houseName={data.house.name}
      />

      <PressingCartTransferBanner
        houseId={data.house.id}
        houseName={data.house.name}
        items={data.items}
        cartHouseId={cart.houseId}
        cartItemsCount={cart.items.length}
        isHydrated={cart.isHydrated}
        onTransfer={(hId, hName, itms) =>
          cart.transferCartToHouse(hId, hName, itms)
        }
        onClearCart={cart.clearCart}
      />

      <HouseExclusionsBanner exclusions={data.exclusions} />

      <PressingCategoryNav
        categories={categoriesWithCounts}
        activeCategory={activeCategory}
        onSelectCategory={setActiveCategory}
        services={data.services}
        activeServiceSlug={activeServiceSlug}
        onSelectService={setActiveServiceSlug}
        fabrics={uniqueFabrics}
        activeFabricId={activeFabricId}
        onSelectFabric={setActiveFabricId}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
          <div className="lg:col-span-2 space-y-10">
            {filteredArticles.length === 0 ? (
              <div className="py-16 text-center bg-card rounded-2xl border border-border shadow-xs p-6">
                <p className="text-sm text-muted-foreground font-medium">
                  {t("noArticlesMatch")}
                </p>
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                {filteredArticles.map((art) => {
                  const firstVariant = art.variants[0];
                  const localizedItemName = pickLocalizedName(
                    {
                      nameFr: art.itemNameFr,
                      nameSw: firstVariant?.itemNameSw,
                    },
                    locale
                  );
                  const localizedServiceName = pickLocalizedName(
                    {
                      nameFr: art.serviceNameFr,
                      nameSw: firstVariant?.serviceNameSw,
                    },
                    locale
                  );
                  return (
                    <PressingArticleCard
                      key={art.key}
                      itemName={localizedItemName}
                      itemCategory={art.itemCategory}
                      serviceName={localizedServiceName}
                      variants={art.variants}
                      activeFabricId={activeFabricId}
                      getQuantityInCart={getQuantityInCart}
                      onUpdateQuantity={handleUpdateQuantity}
                      isHouseAvailable={isHouseAvailable}
                      usdExchangeRate={usdExchangeRate}
                    />
                  );
                })}
              </div>
            )}

            <PressingDeliverySelector
              neighborhoods={neighborhoodOptions}
              selectedNeighborhoodId={cart.customerNeighborhoodId}
              onSelectNeighborhood={(id) => cart.setCustomerNeighborhoodId(id)}
            />

            <PressingPracticalInfo
              weeklyHours={data.weeklyHours}
              description={data.house.description}
              createdAt={data.house.createdAt}
              houseName={data.house.name}
              neighborhoodName={data.house.neighborhoodName}
              zoneName={data.house.zoneName}
              coords={data.house.coords}
            />

            <PressingReviewsSection
              houseId={data.house.id}
              houseName={data.house.name}
              initialReviews={initialReviews}
              stats={stats}
              eligibleOrders={eligibleOrders}
              isAuthenticated={isAuthenticated}
              reviewActionSlot={reviewActionSlot}
            />
          </div>

          <div className="hidden lg:block">
            <PressingDecisionCard
              turnaroundHours={data.house.turnaroundHours}
              minimumOrderAmount={data.house.minimumOrderAmount}
              subtotalCdf={activeSubtotal}
              totalItemsCount={totalItemsCount}
              isPaused={Boolean(data.house.isPaused)}
              isOpenNow={Boolean(data.house.isOpenNow)}
              deliveryFee={selectedNeighborhood?.deliveryFeeCdf ?? null}
              neighborhoodName={selectedNeighborhood?.name}
              onProceedOrder={handleProceedOrder}
            />
          </div>
        </div>
      </div>

      <PressingMobileCartBar
        totalItemsCount={totalItemsCount}
        subtotalCdf={activeSubtotal}
        minimumOrderAmount={data.house.minimumOrderAmount}
        onProceedOrder={handleProceedOrder}
        houseName={data.house.name}
      />
    </div>
  );
}
