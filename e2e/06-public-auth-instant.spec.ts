import { test, expect } from "@playwright/test";
import { instant } from "@next/playwright";

const BASE_URL =
  process.env.PLAYWRIGHT_TEST_BASE_URL || "http://localhost:3000";

const VIEWPORTS = [
  { label: "desktop", width: 1280, height: 800 },
  { label: "mobile", width: 390, height: 844 },
] as const;

for (const vp of VIEWPORTS) {
  test.describe(`Public & Auth instant() navigation (${vp.label})`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    test("initial load on / commits root fallback shell under instant(), then streams hero heading and primary CTA", async ({
      page,
    }) => {
      await instant(
        page,
        async () => {
          await page.goto(`${BASE_URL}/`);
          await expect(page.locator('[role="status"]').first()).toBeVisible();
        },
        { baseURL: BASE_URL }
      );

      await expect(page.locator("h1").first()).toBeVisible();
      await expect(
        page.getByRole("link", { name: /commander|order/i }).first()
      ).toBeVisible();
    });

    test("initial load on /login commits root fallback shell under instant(), then streams form inputs", async ({
      page,
    }) => {
      await instant(
        page,
        async () => {
          await page.goto(`${BASE_URL}/login`);
          await expect(page.locator('[role="status"]').first()).toBeVisible();
        },
        { baseURL: BASE_URL }
      );

      await expect(page.locator("#login-email")).toBeVisible();
      await expect(page.locator("#login-password")).toBeVisible();
    });

    test("soft navigation / -> /houses commits navbar and search skeleton under instant(), then streams houses", async ({
      page,
    }) => {
      await page.goto(`${BASE_URL}/`);
      const housesLink =
        vp.label === "desktop"
          ? page.locator('header nav a[href="/houses"]').first()
          : page.locator('main a[href="/houses"]').first();
      await expect(housesLink).toBeVisible();

      await instant(page, async () => {
        await housesLink.click();
        await expect(page).toHaveURL(/\/houses$/);
        await expect(
          page.getByRole("banner").filter({ visible: true }).first()
        ).toBeVisible();
      });

      await expect(
        page.getByRole("heading", { level: 1 }).filter({ visible: true }).first()
      ).toBeVisible();
    });

    test("soft navigation / -> /partners/apply commits hero and form under instant()", async ({
      page,
    }) => {
      await page.goto(`${BASE_URL}/`);
      const partnerLink = page
        .locator('footer a[href="/partners/apply"]')
        .first();
      await expect(partnerLink).toBeVisible();

      await instant(page, async () => {
        await partnerLink.click();
        await expect(page).toHaveURL(/\/partners\/apply$/);
        await expect(
          page
            .getByRole("heading", { level: 1, name: /partenaire|partner|mshirika/i })
            .first()
        ).toBeVisible();
        await expect(
          page.locator("main form").filter({ visible: true }).first()
        ).toBeVisible();
      });
    });

    test("soft navigation / -> /faq, /coverage, and /privacy commits shells under instant()", async ({
      page,
    }) => {
      await page.goto(`${BASE_URL}/`);

      const faqLink = page.locator('footer a[href="/faq"]').first();
      await expect(faqLink).toBeVisible();
      await instant(page, async () => {
        await faqLink.click();
        await expect(page).toHaveURL(/\/faq$/);
        await expect(
          page.getByRole("banner").filter({ visible: true }).first()
        ).toBeVisible();
      });
      await expect(
        page.getByRole("heading", { level: 1 }).filter({ visible: true }).first()
      ).toBeVisible();

      const coverageLink = page
        .locator('main a[href="/coverage"]')
        .filter({ visible: true })
        .first();
      await expect(coverageLink).toBeVisible();
      await instant(page, async () => {
        await coverageLink.click();
        await expect(page).toHaveURL(/\/coverage$/);
        await expect(
          page.locator("main").filter({ visible: true }).first()
        ).toBeVisible();
      });
      await expect(
        page.locator("main form").filter({ visible: true }).first()
      ).toBeVisible();

      const privacyLink = page
        .locator('footer a[href="/privacy"]')
        .filter({ visible: true })
        .first();
      await expect(privacyLink).toBeVisible();
      await instant(page, async () => {
        await privacyLink.click();
        await expect(page).toHaveURL(/\/privacy$/);
        await expect(
          page.locator("article").filter({ visible: true }).first()
        ).toBeVisible();
        await expect(
          page.getByRole("heading", { level: 1 }).filter({ visible: true }).first()
        ).toBeVisible();
      });
    });

    test("soft navigation across auth pages (/login -> /register -> /forgot-password) commits forms under instant()", async ({
      page,
    }) => {
      await page.goto(`${BASE_URL}/login`);
      await expect(page.locator("#login-email")).toBeVisible();

      const registerLink = page.locator('a[href="/register"]').first();
      await expect(registerLink).toBeVisible();
      await instant(page, async () => {
        await registerLink.click();
        await expect(page).toHaveURL(/\/register$/);
        await expect(
          page
            .getByRole("heading", { level: 1, name: /créer|create|fungua/i })
            .first()
        ).toBeVisible();
        await expect(
          page.locator("main form").filter({ visible: true }).first()
        ).toBeVisible();
      });

      const loginBackLink = page.locator('a[href="/login"]').first();
      await loginBackLink.click();
      await expect(page).toHaveURL(/\/login$/);

      const forgotLink = page.locator('a[href="/forgot-password"]').first();
      await expect(forgotLink).toBeVisible();
      await instant(page, async () => {
        await forgotLink.click();
        await expect(page).toHaveURL(/\/forgot-password$/);
        await expect(
          page
            .getByRole("heading", { level: 1, name: /oublié|forgot|umesahau/i })
            .first()
        ).toBeVisible();
        await expect(
          page.locator("main form").filter({ visible: true }).first()
        ).toBeVisible();
      });
    });

    test("soft navigation /houses -> /houses/[houseSlug] commits shared App Shell under instant() and streams house storefront", async ({
      page,
      request,
    }) => {
      const sitemapRes = await request.get(`${BASE_URL}/sitemap.xml`);
      expect(sitemapRes.ok()).toBe(true);
      const sitemapXml = await sitemapRes.text();
      const hasSeededHouse = /<loc>[^<]*\/houses\/[^</]+<\/loc>/.test(
        sitemapXml
      );
      test.skip(!hasSeededHouse, "No active approved houses seeded in database");

      await page.goto(`${BASE_URL}/houses`);
      const firstHouseLink = page.locator('a[href^="/houses/"]').first();
      await expect(firstHouseLink).toBeVisible();

      const targetHref = await firstHouseLink.getAttribute("href");
      expect(targetHref).toBeTruthy();

      await instant(page, async () => {
        await firstHouseLink.click();
        await expect(page).toHaveURL(new RegExp(`${targetHref}$`));
        await expect(
          page.getByRole("banner").filter({ visible: true }).first()
        ).toBeVisible();
        await expect(
          page.locator('[role="status"]').filter({ visible: true }).first()
        ).toBeVisible();
      });

      await expect(
        page.getByRole("heading", { level: 1 }).filter({ visible: true }).first()
      ).toBeVisible();
      await expect(page.locator("#avis")).toBeVisible();
    });
  });
}

test("cookie-based NEXT_LOCALE switching updates rendered language cleanly", async ({
  page,
  context,
}) => {
  await context.addCookies([
    {
      name: "NEXT_LOCALE",
      value: "en",
      url: BASE_URL,
    },
  ]);

  await page.goto(`${BASE_URL}/login`);
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    /sign in|welcome|log in/i
  );
});
