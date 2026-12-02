// @vitest-environment jsdom

import "@/test/ui-sdk-setup";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  mockDeleteAddressAction,
  mockSetDefaultAddressAction,
  mockGetUserNotificationsAction,
  mockMarkAllNotificationsReadAction,
} = vi.hoisted(() => ({
  mockDeleteAddressAction: vi.fn(),
  mockSetDefaultAddressAction: vi.fn(),
  mockGetUserNotificationsAction: vi.fn(),
  mockMarkAllNotificationsReadAction: vi.fn(),
}));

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

vi.mock("@/actions/customer-account.actions", () => ({
  deleteAddressAction: mockDeleteAddressAction,
  setDefaultAddressAction: mockSetDefaultAddressAction,
  createAddressAction: vi.fn(),
}));

vi.mock("@/actions/notifications.actions", () => ({
  getUserNotificationsAction: mockGetUserNotificationsAction,
  markAllNotificationsReadAction: mockMarkAllNotificationsReadAction,
}));

import { AddressesList } from "../addresses-list";
import { NotificationsInboxWidget } from "@/components/notifications/notifications-inbox-widget";

describe("Phase 6 — Account AlertDialog & Notifications Popover UI", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockDeleteAddressAction.mockResolvedValue({ success: true });
    mockGetUserNotificationsAction.mockResolvedValue({
      ok: true,
      value: { items: [], unreadCount: 0 },
    });
  });

  it("opens an AlertDialog to confirm address deletion without calling window.confirm", async () => {
    const user = userEvent.setup();
    const confirmSpy = vi.spyOn(window, "confirm");

    render(
      <AddressesList
        addresses={[
          {
            id: "11111111-1111-4111-8111-111111111111",
            userId: "usr_1",
            label: "Maison",
            neighborhoodId: "22222222-2222-4222-8222-222222222222",
            neighborhoodName: "Ndendere",
            landmark: "Avenue Kibombo 14",
            phone: "+243991234567",
            isDefault: false,
            createdAt: new Date("2026-12-01T10:00:00Z"),
          },
        ]}
        neighborhoods={[]}
      />
    );

    const deleteButton = screen.getByRole("button", {
      name: "account.deleteAddress",
    });
    await user.click(deleteButton);

    expect(confirmSpy).not.toHaveBeenCalled();
    expect(
      await screen.findByText("account.deleteDialogTitle")
    ).toBeTruthy();
    expect(mockDeleteAddressAction).not.toHaveBeenCalled();

    const confirmButton = screen.getByRole("button", {
      name: "account.deleteDialogConfirm",
    });
    await user.click(confirmButton);

    await waitFor(() => {
      expect(mockDeleteAddressAction).toHaveBeenCalledWith(
        "11111111-1111-4111-8111-111111111111"
      );
    });
  });

  it("opens notifications popover on click and dismisses cleanly on Escape", async () => {
    const user = userEvent.setup();

    render(<NotificationsInboxWidget initialUnreadCount={2} />);

    const trigger = screen.getByRole("button", {
      name: "notifications.title",
    });
    await user.click(trigger);

    expect(await screen.findByText("notifications.viewAll →")).toBeTruthy();

    await user.keyboard("{Escape}");

    await waitFor(() => {
      expect(
        screen.queryByText("notifications.viewAll →")
      ).toBeNull();
    });
  });
});
