// @vitest-environment jsdom

import "@/test/ui-sdk-setup";
import { NextIntlClientProvider } from "next-intl";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import enMessages from "../../../../messages/en.json";
import { OrderReviewModal, type OrderReviewModalProps } from "../order-review-modal";

const BASE_PROPS: OrderReviewModalProps = {
  open: true,
  onCancel: vi.fn(),
  onConfirm: vi.fn(),
  isSubmitting: false,
  houseName: "Pressing Lac Kivu",
  customerName: "Jean",
  slot: {
    start: new Date("2026-06-15T08:00:00.000Z"),
    end: new Date("2026-06-15T10:00:00.000Z"),
  },
  neighborhood: {
    id: "neigh-1",
    name: "Ibanda",
    zoneId: "zone-1",
    zoneName: "Ibanda",
    status: "served",
    pauseReason: null,
    centroid: null,
  } as OrderReviewModalProps["neighborhood"],
  landmark: "Avenue Lumumba #23",
  phone: "0991234567",
  lines: [
    {
      key: "svc-1:item-1:fab-1",
      quantity: 2,
      itemName: "Chemise",
      serviceName: "Lavage",
      fabricName: "Coton",
      unitPrice: 3500,
      lineTotal: 7000,
    },
  ],
  hasCompleteLines: true,
  totalItemsCount: 2,
  subtotalCdf: 7000,
  deliveryFeeCdf: 2500,
  totalDue: 9500,
  usdEquivalentFormatted: "$3.28",
  isEstimating: false,
  estimateError: null,
};

function renderModal(overrides: Partial<OrderReviewModalProps> = {}) {
  const props: OrderReviewModalProps = {
    ...BASE_PROPS,
    onCancel: vi.fn(),
    onConfirm: vi.fn(),
    ...overrides,
  };

  render(
    <NextIntlClientProvider locale="en" messages={enMessages}>
      <OrderReviewModal {...props} />
    </NextIntlClientProvider>
  );

  return props;
}

describe("OrderReviewModal", () => {
  it("renders summary details, server-priced items, totals, and cash-on-delivery note", () => {
    renderModal();

    expect(screen.getByText("Confirm your order")).toBeTruthy();
    expect(screen.getByText("Pressing Lac Kivu")).toBeTruthy();
    expect(screen.getByText("Jean")).toBeTruthy();
    expect(screen.getByText("Ibanda (Ibanda) — Avenue Lumumba #23")).toBeTruthy();
    expect(screen.getByText("+243 99 123 4567")).toBeTruthy();
    expect(screen.getByText("2 × Chemise")).toBeTruthy();
    expect(screen.getByText("Lavage · Coton")).toBeTruthy();
    expect(screen.getByText("9,500 CDF")).toBeTruthy();
    expect(screen.getByText("$3.28")).toBeTruthy();
    expect(screen.getByText("Payment in cash on delivery")).toBeTruthy();
  });

  it("calls onConfirm without calling onCancel when Confirm order is clicked", async () => {
    const user = userEvent.setup();
    const props = renderModal();

    await user.click(screen.getByRole("button", { name: "Confirm order" }));

    expect(props.onConfirm).toHaveBeenCalledTimes(1);
    expect(props.onCancel).not.toHaveBeenCalled();
  });

  it("calls onCancel when Edit is clicked", async () => {
    const user = userEvent.setup();
    const props = renderModal();

    await user.click(screen.getByRole("button", { name: "Edit" }));

    expect(props.onCancel).toHaveBeenCalledTimes(1);
    expect(props.onConfirm).not.toHaveBeenCalled();
  });

  it("disables Confirm order when estimating, submitting, errored, or incomplete", () => {
    const { rerender } = render(
      <NextIntlClientProvider locale="en" messages={enMessages}>
        <OrderReviewModal {...BASE_PROPS} isEstimating />
      </NextIntlClientProvider>
    );
    expect(
      (screen.getByRole("button", { name: "Confirm order" }) as HTMLButtonElement)
        .disabled
    ).toBe(true);

    rerender(
      <NextIntlClientProvider locale="en" messages={enMessages}>
        <OrderReviewModal {...BASE_PROPS} estimateError="Estimate failed" />
      </NextIntlClientProvider>
    );
    expect(
      (screen.getByRole("button", { name: "Confirm order" }) as HTMLButtonElement)
        .disabled
    ).toBe(true);

    rerender(
      <NextIntlClientProvider locale="en" messages={enMessages}>
        <OrderReviewModal {...BASE_PROPS} hasCompleteLines={false} />
      </NextIntlClientProvider>
    );
    expect(
      (screen.getByRole("button", { name: "Confirm order" }) as HTMLButtonElement)
        .disabled
    ).toBe(true);

    rerender(
      <NextIntlClientProvider locale="en" messages={enMessages}>
        <OrderReviewModal {...BASE_PROPS} isSubmitting />
      </NextIntlClientProvider>
    );
    expect(
      (screen.getByRole("button", { name: /Creating order/ }) as HTMLButtonElement)
        .disabled
    ).toBe(true);
    expect(
      (screen.getByRole("button", { name: "Edit" }) as HTMLButtonElement).disabled
    ).toBe(true);
  });
});
