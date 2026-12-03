// @vitest-environment jsdom

import "@/test/ui-sdk-setup";
import { Suspense, use } from "react";
import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi, beforeEach } from "vitest";
import type { AuthenticatedUser } from "@/services/auth/guards";

vi.mock("next-intl", () => ({
  useLocale: () => "fr",
  useTranslations: (ns?: string) => (key: string) =>
    ns ? `${ns}.${key}` : key,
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

vi.mock("next/image", () => ({
  default: ({ alt }: { alt: string }) => <span data-alt={alt} />,
}));

vi.mock("@/actions/auth.actions", () => ({
  logoutAction: vi.fn(),
}));

vi.mock("@/components/notifications/notifications-inbox-widget", () => ({
  NotificationsInboxWidget: () => <div data-testid="notifications-widget" />,
}));

import { MobileNavProvider } from "@/components/home/header/mobile-nav-context";
import { NavbarFallback } from "@/components/home/header/navbar-fallback";
import { Navbar } from "@/components/home/header/navbar";

function createDeferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((r) => {
    resolve = r;
  });
  return { promise, resolve };
}

function SuspendedNavbar({
  userPromise,
}: {
  userPromise: Promise<AuthenticatedUser | null>;
}) {
  const user = use(userPromise);
  return <Navbar user={user} />;
}

describe("MobileNavProvider + SessionNavbar Suspense preservation", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("keeps MobileNavDrawer open when Suspense resolves from fallback to null user", async () => {
    const user = userEvent.setup();
    const deferred = createDeferred<AuthenticatedUser | null>();

    await act(async () => {
      render(
        <MobileNavProvider>
          <Suspense fallback={<NavbarFallback />}>
            <SuspendedNavbar userPromise={deferred.promise} />
          </Suspense>
        </MobileNavProvider>
      );
    });

    const openBtn = screen.getByRole("button", { name: "nav.openMenu" });
    await user.click(openBtn);

    const drawer = await screen.findByRole("dialog");
    expect(drawer).toBeTruthy();

    await act(async () => {
      deferred.resolve(null);
      await deferred.promise;
    });

    await waitFor(() => {
      expect(screen.getByRole("dialog")).toBe(drawer);
    });
    expect(within(drawer).getByRole("link", { name: /nav\.login/i })).toBeTruthy();
  });

  it("keeps MobileNavDrawer open and updates user links in place when auth resolves", async () => {
    const user = userEvent.setup();
    const deferred = createDeferred<AuthenticatedUser | null>();

    await act(async () => {
      render(
        <MobileNavProvider>
          <Suspense fallback={<NavbarFallback />}>
            <SuspendedNavbar userPromise={deferred.promise} />
          </Suspense>
        </MobileNavProvider>
      );
    });

    await user.click(screen.getByRole("button", { name: "nav.openMenu" }));
    const drawer = await screen.findByRole("dialog");
    expect(within(drawer).getByRole("link", { name: /nav\.login/i })).toBeTruthy();

    await act(async () => {
      deferred.resolve({
        id: "cust-1",
        email: "amedee@example.com",
        name: "Amedee",
        role: "customer",
        status: "active",
        isGuest: false,
      });
      await deferred.promise;
    });

    await waitFor(() => {
      expect(screen.getByRole("dialog")).toBe(drawer);
      expect(within(drawer).getByRole("link", { name: /nav\.myOrders/i })).toBeTruthy();
    });
    expect(within(drawer).queryByRole("link", { name: /nav\.login/i })).toBeNull();
  });
});
