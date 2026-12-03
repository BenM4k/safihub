import { test, expect } from "@playwright/test";
import { instant } from "@next/playwright";

const BASE_URL =
  process.env.PLAYWRIGHT_TEST_BASE_URL || "http://localhost:3000";

const VIEWPORTS = [
  { label: "desktop", width: 1280, height: 800 },
  { label: "mobile", width: 390, height: 844 },
] as const;

for (const vp of VIEWPORTS) {
  test.describe(`Legal, Cart, Checkout & Protected Route Shells (${vp.label})`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    test("soft navigation across /(legal)/* (/privacy -> /terms -> /security -> /consent) commits full articles under instant()", async ({
      page,
    }) => {
      await page.goto(`${BASE_URL}/privacy`);
      await expect(page.locator("article").first()).toBeVisible();

      const steps = [
        { href: "/terms", urlRe: /\/terms$/ },
        { href: "/security", urlRe: /\/security$/ },
        { href: "/consent", urlRe: /\/consent$/ },
      ] as const;

      for (const step of steps) {
        const tabLink = page
          .locator(`a[href="${step.href}"]`)
          .filter({ visible: true })
          .first();
        await expect(tabLink).toBeVisible();

        await instant(page, async () => {
          await tabLink.click();
          await expect(page).toHaveURL(step.urlRe);
          await expect(
            page.locator("article").filter({ visible: true }).first()
          ).toBeVisible();
          await expect(
            page.getByRole("heading", { level: 1 }).filter({ visible: true }).first()
          ).toBeVisible();
        });
      }
    });

    test("/cart commits root shell under instant(), streams empty-cart UI, and soft-navigates to /houses", async ({
      page,
    }) => {
      await instant(
        page,
        async () => {
          await page.goto(`${BASE_URL}/cart`);
          await expect(page.locator('[role="status"]').first()).toBeVisible();
        },
        { baseURL: BASE_URL }
      );
      await expect(page.locator("main h1").first()).toBeVisible();

      const cartToHouses = page
        .locator('main a[href="/houses"]')
        .filter({ visible: true })
        .first();
      await expect(cartToHouses).toBeVisible();
      await instant(page, async () => {
        await cartToHouses.click();
        await expect(page).toHaveURL(/\/houses$/);
        await expect(
          page.getByRole("banner").filter({ visible: true }).first()
        ).toBeVisible();
      });
    });

    test("/checkout commits root shell under instant() and streams empty-cart UI", async ({
      page,
    }) => {
      await instant(
        page,
        async () => {
          await page.goto(`${BASE_URL}/checkout`);
          await expect(page.locator('[role="status"]').first()).toBeVisible();
        },
        { baseURL: BASE_URL }
      );
      await expect(page.locator("main h3").first()).toBeVisible();
    });

    test("unauthenticated visits to /orders, /account, /notifications, /courier, and /partner enforce server-side guards", async ({
      page,
    }) => {
      for (const protectedRoute of [
        {
          path: "/orders",
          expectedUrl: /\/login\?callbackUrl=(\/|%2F)orders/,
        },
        {
          path: "/account",
          expectedUrl: /\/login\?callbackUrl=(\/|%2F)account/,
        },
        {
          path: "/notifications",
          expectedUrl: /\/login\?callbackUrl=(\/|%2F)notifications/,
        },
        {
          path: "/courier",
          expectedUrl: /\/login(\?|$)/,
        },
        {
          path: "/partner",
          expectedUrl: /\/login(\?|$)/,
        },
      ]) {
        await page.goto(`${BASE_URL}${protectedRoute.path}`);
        await expect(page).toHaveURL(protectedRoute.expectedUrl);
      }

      await page.goto(`${BASE_URL}/partner/kivu-pressing-pro`);
      await expect(page.getByText("404", { exact: true }).first()).toBeVisible();
      await expect(
        page.getByRole("heading", { level: 1 }).first()
      ).toBeVisible();
      await expect(
        page.locator('a[href="/partner/kivu-pressing-pro/orders"]')
      ).toHaveCount(0);
    });
  });
}
