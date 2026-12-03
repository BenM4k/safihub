import { test, expect } from "@playwright/test";
import { instant } from "@next/playwright";

const BASE_URL =
  process.env.PLAYWRIGHT_TEST_BASE_URL || "http://localhost:3000";
const PARTNER_EMAIL = process.env.E2E_PARTNER_EMAIL;
const PARTNER_PASSWORD = process.env.E2E_PARTNER_PASSWORD;
const PARTNER_SLUG = process.env.E2E_PARTNER_SLUG;

const VIEWPORTS = [
  { label: "desktop", width: 1280, height: 800 },
  { label: "mobile", width: 390, height: 844 },
] as const;

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

for (const vp of VIEWPORTS) {
  test.describe(`Partner Portal /partner/[houseSlug]/* instant() navigation (${vp.label})`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    test("signed-in partner soft navigations across workspace sub-routes commit shells immediately under instant()", async ({
      page,
    }) => {
      test.skip(
        !PARTNER_EMAIL || !PARTNER_PASSWORD,
        "E2E_PARTNER_EMAIL and E2E_PARTNER_PASSWORD must be configured to run authenticated partner instant() navigation tests"
      );

      // 1. Authenticate via /login
      await page.goto(`${BASE_URL}/login`);
      await page.locator("#login-email").fill(PARTNER_EMAIL!);
      await page.locator("#login-password").fill(PARTNER_PASSWORD!);
      await page.locator('main form button[type="submit"]').first().click();

      await page.waitForURL((url) => !url.pathname.startsWith("/login"));

      // 2. Enter partner workspace explicitly via E2E_PARTNER_SLUG, single-house redirect, or /partner chooser
      if (PARTNER_SLUG) {
        await page.goto(`${BASE_URL}/partner/${PARTNER_SLUG}`);
        await page.waitForURL(
          new RegExp(`/partner/${escapeRegExp(PARTNER_SLUG)}$`)
        );
      } else {
        await page.goto(`${BASE_URL}/partner`);
        await expect(async () => {
          const currentPath = new URL(page.url()).pathname;
          if (/^\/partner\/[^/]+$/.test(currentPath)) {
            return;
          }
          const chooserLink = page
            .locator('a[href^="/partner/"]')
            .filter({ visible: true })
            .first();
          await expect(chooserLink).toBeVisible();
        }).toPass({ timeout: 15_000 });

        if (!/^\/partner\/[^/]+$/.test(new URL(page.url()).pathname)) {
          const chooserLink = page
            .locator('a[href^="/partner/"]')
            .filter({ visible: true })
            .first();
          await chooserLink.click();
          await page.waitForURL(/\/partner\/[^/]+$/);
        }
      }

      const resolvedSlug =
        PARTNER_SLUG ||
        new URL(page.url()).pathname.split("/").filter(Boolean)[1];
      expect(resolvedSlug).toBeTruthy();

      const basePath = `/partner/${resolvedSlug}`;

      // Wait for dashboard main content & house heading before testing soft navigations
      const initialDashboardHeading = page
        .locator("main h1")
        .filter({ visible: true })
        .first();
      await expect(initialDashboardHeading).toBeVisible();
      const houseName = (await initialDashboardHeading.textContent())?.trim();
      expect(houseName).toBeTruthy();

      // 3. Hoisted-header routes: real destination h1 commits synchronously inside instant(),
      // and streamed content finishes loading once instant() releases the lock
      const hoistedRoutes = [
        {
          href: `${basePath}/orders`,
          heading: /Commandes de l'atelier|House Orders|Maagizo ya Karakana/i,
          assertLoaded: async () => {
            await expect(
              page
                .locator(
                  'main [role="tablist"], main input, main table, main a[href*="/orders/"]'
                )
                .filter({ visible: true })
                .first()
            ).toBeVisible();
          },
        },
        {
          href: `${basePath}/catalogue`,
          heading: /Catalogue et tarifs|Catalogue & Pricing|Katalogi na bei/i,
          assertLoaded: async () => {
            await expect(
              page
                .locator('main [role="status"][aria-busy="true"]')
                .filter({ visible: true })
            ).toHaveCount(0);
          },
        },
        {
          href: `${basePath}/settlements`,
          heading: /Revenus et versements|Earnings & Payouts|Mapato na Malipo/i,
          assertLoaded: async () => {
            await expect(
              page
                .locator('main [role="status"][aria-busy="true"]')
                .filter({ visible: true })
            ).toHaveCount(0);
          },
        },
      ] as const;

      for (const route of hoistedRoutes) {
        const navLink = page
          .locator(`a[href="${route.href}"]`)
          .filter({ visible: true })
          .first();
        await expect(navLink).toBeVisible();

        const destHeading = page.locator("main h1", { hasText: route.heading });

        await instant(page, async () => {
          await navLink.click();
          await expect(page).toHaveURL(
            new RegExp(`${escapeRegExp(route.href)}$`)
          );
          await expect(
            destHeading.filter({ visible: true }).first()
          ).toBeVisible();
        });

        await expect(
          destHeading.filter({ visible: true }).first()
        ).toBeVisible();
        await route.assertLoaded();
      }

      // 4. Secondary routes (/hours, /coverage, /settings): assert destination-specific skeleton
      // (or destination heading if cached) inside instant(), then real loaded heading after release
      const secondaryRoutes = [
        {
          suffix: "/hours",
          skeleton: page.locator(
            '[role="status"][aria-label="Chargement des horaires d\'ouverture et fermetures"]'
          ),
          heading: page.locator("main h1", {
            hasText: /Horaires et fermetures|Hours and Closures|Saa za Kazi na Kufungwa/i,
          }),
        },
        {
          suffix: "/coverage",
          skeleton: page.locator(
            '[role="status"][aria-label="Chargement du périmètre de couverture"]'
          ),
          heading: page.locator("main h1", {
            hasText: /Zones couvertes|Covered Zones|Kanda Zinazohudumiwa/i,
          }),
        },
        {
          suffix: "/settings",
          skeleton: page.getByRole("status", {
            name: /Chargement des paramètres de votre atelier|Loading workshop settings|Inapakia mipangilio ya karakana/i,
          }),
          heading: page.locator("main h1", {
            hasText: /Paramètres du pressing|House Settings|Mipangilio ya Karakana/i,
          }),
        },
      ] as const;

      for (const route of secondaryRoutes) {
        if (vp.label === "mobile") {
          const moreBtn = page
            .locator('[data-tour-id="tour-mobile-tab-more"]')
            .filter({ visible: true })
            .first();
          await expect(moreBtn).toBeVisible();
          await moreBtn.click();
        }

        const targetHref = `${basePath}${route.suffix}`;
        const navLink = page
          .locator(`a[href="${targetHref}"]`)
          .filter({ visible: true })
          .first();
        await expect(navLink).toBeVisible();

        await instant(page, async () => {
          await navLink.click();
          await expect(page).toHaveURL(
            new RegExp(`${escapeRegExp(targetHref)}$`)
          );
          await expect(
            route.skeleton.or(route.heading).filter({ visible: true }).first()
          ).toBeVisible();
        });

        await expect(
          route.heading.filter({ visible: true }).first()
        ).toBeVisible();
        await expect(
          route.skeleton.filter({ visible: true })
        ).toHaveCount(0);
      }

      // 5. Return to dashboard root under instant(): assert dashboard skeleton or house heading,
      // then verify loaded house heading after instant() releases
      const dashboardLink = page
        .locator(`a[href="${basePath}"]`)
        .filter({ visible: true })
        .first();
      await expect(dashboardLink).toBeVisible();

      const dashboardSkeleton = page.getByRole("status", {
        name: /Chargement du tableau de bord|Loading dashboard|Inapakia dashibodi/i,
      });
      const dashboardHeading = page.locator("main h1", {
        hasText: houseName!,
      });

      await instant(page, async () => {
        await dashboardLink.click();
        await expect(page).toHaveURL(
          new RegExp(`${escapeRegExp(basePath)}$`)
        );
        await expect(
          dashboardSkeleton
            .or(dashboardHeading)
            .filter({ visible: true })
            .first()
        ).toBeVisible();
      });

      await expect(
        dashboardHeading.filter({ visible: true }).first()
      ).toBeVisible();
      await expect(
        dashboardSkeleton.filter({ visible: true })
      ).toHaveCount(0);
    });
  });
}
