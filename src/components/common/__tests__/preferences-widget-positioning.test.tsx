// @vitest-environment jsdom

import "@/test/ui-sdk-setup";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { mockUsePathname } = vi.hoisted(() => ({
  mockUsePathname: vi.fn<() => string>(),
}));

vi.mock("next/navigation", () => ({
  usePathname: mockUsePathname,
  useRouter: () => ({ refresh: vi.fn(), push: vi.fn() }),
}));

vi.mock("next-intl", () => ({
  useLocale: () => "fr",
  useTranslations: (ns?: string) => (key: string) =>
    ns ? `${ns}.${key}` : key,
}));

vi.mock("next-themes", () => ({
  useTheme: () => ({ theme: "light", setTheme: vi.fn() }),
}));

vi.mock("@/actions/locale", () => ({
  setLocaleAction: vi.fn(),
}));

import { PreferencesWidget } from "../preferences-widget";

describe("PreferencesWidget mobile bottom-nav offset", () => {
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

  afterEach(() => {
    cleanup();
  });

  it.each(["/partner/example", "/courier", "/admin"])(
    "lifts the floating widget above the portal bottom nav on %s",
    (pathname) => {
      mockUsePathname.mockReturnValue(pathname);

      render(<PreferencesWidget />);

      const trigger = screen.getByRole("button", { name: "preferences.open" });
      const wrapper = trigger.closest(".fixed");
      expect(wrapper).not.toBeNull();
      expect(wrapper?.className).toContain("bottom-[4.25rem]");
      expect(wrapper?.className).not.toContain("bottom-5");
    }
  );

  it("keeps the default bottom offset on /partner chooser (control)", () => {
    mockUsePathname.mockReturnValue("/partner");

    render(<PreferencesWidget />);

    const trigger = screen.getByRole("button", { name: "preferences.open" });
    const wrapper = trigger.closest(".fixed");
    expect(wrapper).not.toBeNull();
    expect(wrapper?.className).toContain("bottom-5");
    expect(wrapper?.className).not.toContain("bottom-[4.25rem]");
  });
});
