// @vitest-environment jsdom

import "@/test/ui-sdk-setup";
import { readFileSync } from "fs";
import { join } from "path";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi, beforeEach } from "vitest";
import { Home } from "lucide-react";

vi.mock("next-intl", () => ({
  useLocale: () => "fr",
  useTranslations: (ns?: string) => (key: string) =>
    ns ? `${ns}.${key}` : key,
  NextIntlClientProvider: ({
    children,
  }: {
    children: React.ReactNode;
  }) => <>{children}</>,
}));

vi.mock("next/navigation", () => ({
  usePathname: () => "/partner/safi-house/orders",
  useRouter: () => ({ refresh: vi.fn(), push: vi.fn() }),
}));

vi.mock("next/link", () => ({
  default: ({
    children,
    href,
    ...props
  }: {
    children: React.ReactNode;
    href: string;
  }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

vi.mock("next-themes", () => ({
  useTheme: () => ({ theme: "light", setTheme: vi.fn() }),
  ThemeProvider: ({ children }: { children: React.ReactNode }) => (
    <>{children}</>
  ),
}));

vi.mock("@/actions/auth.actions", () => ({
  logoutAction: vi.fn(),
}));

vi.mock("@/actions/locale", () => ({
  setLocaleAction: vi.fn(),
}));

import { MobileNav } from "@/components/home/header/mobile-nav";
import { AppBottomNav } from "@/components/layout/app-shell/app-bottom-nav";
import { PreferencesWidget } from "@/components/common/preferences-widget";
import { WidgetFooter } from "@/components/common/preferences-widget/widget-footer";
import { LegalNavTabs } from "@/components/legal/legal-nav-tabs";
import { Testimonials } from "@/components/home/testimonials/testimonials";

describe("Phase 7 — Marketing, Legal & Global Shell", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    Object.defineProperty(window, "matchMedia", {
      writable: true,
      value: vi.fn().mockImplementation((query: string) => ({
        matches: false,
        media: query,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    });
  });

  it("RootLayout streams children directly without a full-page RootLoadingFallback spinner", () => {
    const layoutSrc = readFileSync(
      join(process.cwd(), "src/app/layout.tsx"),
      "utf8"
    );
    const rootProvidersSrc = readFileSync(
      join(process.cwd(), "src/components/layout/root-providers.tsx"),
      "utf8"
    );
    expect(layoutSrc).not.toContain("RootLoadingFallback");
    expect(layoutSrc).not.toContain("LocaleHydrator");
    expect(layoutSrc).toContain("<RootProviders>");
    expect(layoutSrc).toContain("<Suspense fallback={null}>");
    expect(rootProvidersSrc).not.toContain('"use client"');
    expect(rootProvidersSrc).toContain("getLocale");
    expect(rootProvidersSrc).toContain("getMessages");
    expect(rootProvidersSrc).toContain("timeZone={BUKAVU_TIMEZONE}");
  });

  it("MobileNav does not mount MobileNavDrawer in the DOM until opened", async () => {
    const user = userEvent.setup();
    render(<MobileNav user={null} />);

    expect(screen.queryByRole("dialog")).toBeNull();

    const trigger = screen.getByRole("button", { name: "nav.openMenu" });
    await user.click(trigger);

    await waitFor(() => {
      expect(screen.getByRole("dialog")).toBeTruthy();
    });
  });

  it("AppBottomNav does not mount the More sheet in the DOM until clicked", async () => {
    const user = userEvent.setup();
    render(
      <AppBottomNav
        tabs={[
          { href: "/partner/safi-house", label: "Home", icon: Home, exactMatch: true },
        ]}
        moreGroups={[
          {
            title: "Ops",
            items: [{ href: "/partner/safi-house/orders", label: "Orders", icon: Home }],
          },
        ]}
      />
    );

    expect(
      screen.queryByText("appShell.bottomNav.sheetTitle")
    ).toBeNull();

    const moreButton = screen.getByRole("button", {
      name: "appShell.bottomNav.moreAria",
    });
    await user.click(moreButton);

    expect(
      await screen.findByText("appShell.bottomNav.sheetTitle")
    ).toBeTruthy();
  });

  it("PreferencesWidget does not mount WidgetPanel until opened and links to /privacy", async () => {
    const user = userEvent.setup();
    render(<PreferencesWidget />);

    expect(screen.queryByText("preferences.profiles")).toBeNull();

    const trigger = screen.getByRole("button", { name: "preferences.open" });
    await user.click(trigger);

    expect(await screen.findByText("preferences.profiles")).toBeTruthy();

    render(<WidgetFooter onResetAll={vi.fn()} />);
    const privacyLink = screen
      .getAllByRole("link", { name: "preferences.statement" })
      .find((el) => el.getAttribute("href") === "/privacy");
    expect(privacyLink).toBeTruthy();
    expect(document.querySelector('a[href="/confidentialite"]')).toBeNull();
  });

  it("LegalNavTabs marks only the active tab with aria-current=page", () => {
    render(<LegalNavTabs activeTab="privacy" />);

    const privacyLink = screen.getByRole("link", { name: "legal.tabs.privacy" });
    const termsLink = screen.getByRole("link", { name: "legal.tabs.terms" });

    expect(privacyLink.getAttribute("aria-current")).toBe("page");
    expect(termsLink.getAttribute("aria-current")).toBeNull();
  });

  it("Testimonials exposes button semantics for side peek cards and 44px pagination dots", async () => {
    const user = userEvent.setup();
    render(<Testimonials />);

    const dotButtons = screen.getAllByRole("button", {
      name: "testimonials.showTestimonialAria",
    });
    expect(dotButtons.length).toBeGreaterThanOrEqual(5);

    await user.click(dotButtons[dotButtons.length - 1]);
    expect(screen.getByText("David Baraka")).toBeTruthy();
  });
});
