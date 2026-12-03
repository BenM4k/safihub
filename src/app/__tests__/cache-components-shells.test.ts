import { readFileSync } from "fs";
import { join } from "path";
import { describe, expect, it } from "vitest";
import { ROOT_STRIPPED_CLIENT_NAMESPACES } from "@/lib/i18n/scoped-intl-provider";

function readRepoFile(relativePath: string): string {
  return readFileSync(join(process.cwd(), relativePath), "utf8");
}

describe("Cache Components shell readiness across customer, legal & courier routes", () => {
  it("keeps bulky portal namespaces stripped while unblocking account and checkout", () => {
    expect(ROOT_STRIPPED_CLIENT_NAMESPACES).toEqual([
      "admin",
      "house",
      "courier",
    ]);
    expect(readRepoFile("src/app/account/layout.tsx")).not.toContain(
      "ScopedIntlProvider"
    );
    expect(readRepoFile("src/app/checkout/layout.tsx")).not.toContain(
      "ScopedIntlProvider"
    );
  });

  it("removes instant = false from courier layout and suspends auth + scoped i18n", () => {
    const courierLayout = readRepoFile("src/app/courier/layout.tsx");
    expect(courierLayout).not.toContain("instant = false");
    expect(courierLayout).toContain("<Suspense fallback={<CourierShellFallback />}>");
    expect(courierLayout).toContain("<Suspense fallback={<CourierHeader />}>");

    for (const pagePath of [
      "src/app/courier/page.tsx",
      "src/app/courier/cash/page.tsx",
      "src/app/courier/history/page.tsx",
      "src/app/courier/account/page.tsx",
      "src/app/courier/missions/[missionId]/page.tsx",
    ]) {
      expect(readRepoFile(pagePath)).toContain("<Suspense fallback=");
    }
  });

  it("renders /(legal)/consent statically without a coarse Suspense wrapper", () => {
    const consentPage = readRepoFile("src/app/(legal)/consent/page.tsx");
    expect(consentPage).not.toContain("<Suspense");
    expect(consentPage).toContain("<LegalPageHeader activeTab=\"consent\" />");
  });

  it("marks translation-reading skeletons as client components so Suspense fallbacks stay shell-safe", () => {
    for (const skeletonPath of [
      "src/components/legal/legal-page-skeleton.tsx",
      "src/components/account/account-skeleton.tsx",
      "src/components/notifications/notifications-skeleton.tsx",
      "src/components/orders/orders-list-skeleton.tsx",
      "src/components/orders/detail/order-detail-skeleton.tsx",
      "src/components/disputes/dispute-skeleton.tsx",
    ]) {
      const content = readRepoFile(skeletonPath);
      expect(content.startsWith('"use client";')).toBe(true);
    }
  });
});
