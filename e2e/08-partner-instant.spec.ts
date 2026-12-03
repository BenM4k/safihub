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

      // Navigate to /partner (auto-redirects single-house owners to /partner/[houseSlug])
      await page.waitForURL((url) => !url.pathname.startsWith("/login"));
      const entryUrl = PARTNER_SLUG
        ? `${BASE_URL}/partner/${PARTNER_SLUG}`
        : `${BASE_URL}/partner`;
      await page.goto(entryUrl);
      await page.waitForURL(/\/partner\/[^/]+$/);

      const resolvedSlug =
        PARTNER_SLUG ||
        new URL(page.url()).pathname.split("/").filter(Boolean)[1];
      expect(resolvedSlug).toBeTruthy();

      const basePath = `/partner/${resolvedSlug}`;

      // Wait for dashboard main shell before testing soft navigations
      await expect(page.locator("main").filter({ visible: true }).first()).toBeVisible();

      // 2. Routes with hoisted h1 headers commit real headings synchronously inside instant()
      for (const route of [
        { href: `${basePath}/orders`, expectHeading: true },
        { href: `${basePath}/catalogue`, expectHeading: true },
        { href: `${basePath}/settlements`, expectHeading: true },
      ]) {
        const navLink = page
          .locator(`a[href="${route.href}"]`)
          .filter({ visible: true })
          .first();
        await expect(navLink).toBeVisible();

        await instant(page, async () => {
          await navLink.click();
          await expect(page).toHaveURL(new RegExp(`${route.href}$`));
          await expect(
            page.getByRole("heading", { level: 1 }).filter({ visible: true }).first()
          ).toBeVisible();
        });
      }

      // 3. Secondary routes (/hours, /coverage, /settings -> dashboard): on mobile, open More sheet first
      for (const suffix of ["/hours", "/coverage", "/settings"] as const) {
        if (vp.label === "mobile") {
          const moreBtn = page
            .locator('[data-tour-id="tour-mobile-tab-more"]')
            .filter({ visible: true })
            .first();
          await expect(moreBtn).toBeVisible();
          await moreBtn.click();
        }

        const targetHref = `${basePath}${suffix}`;
        const navLink = page
          .locator(`a[href="${targetHref}"]`)
          .filter({ visible: true })
          .first();
        await expect(navLink).toBeVisible();

        await instant(page, async () => {
          await navLink.click();
          await expect(page).toHaveURL(new RegExp(`${targetHref}$`));
          await expect(
            page.locator("main").filter({ visible: true }).first()
          ).toBeVisible();
        });
      }

      // 4. Return to dashboard root under instant()
      const dashboardLink = page
        .locator(`a[href="${basePath}"]`)
        .filter({ visible: true })
        .first();
      await expect(dashboardLink).toBeVisible();

      await instant(page, async () => {
        await dashboardLink.click();
        await expect(page).toHaveURL(new RegExp(`${basePath}$`));
        await expect(
          page.locator("main").filter({ visible: true }).first()
        ).toBeVisible();
      });
    });
  });
}
