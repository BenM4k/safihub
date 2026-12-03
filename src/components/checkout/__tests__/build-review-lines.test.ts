import { describe, expect, it } from "vitest";
import { buildReviewLines } from "../build-review-lines";

describe("buildReviewLines", () => {
  const cartItems = [
    {
      houseItemId: "hi-1",
      serviceId: "svc-1",
      itemId: "item-1",
      fabricId: "fab-1",
      itemName: "Chemise",
      serviceName: "Lavage",
      fabricName: "Coton",
      quantity: 2,
      expectedUnitPrice: 1000,
    },
    {
      houseItemId: "hi-2",
      serviceId: "svc-2",
      itemId: "item-2",
      fabricId: "fab-2",
      itemName: "Pantalon",
      serviceName: "Repassage",
      fabricName: "Lin",
      quantity: 1,
      expectedUnitPrice: 2000,
    },
  ];

  it("merges cart labels with server-calculated prices", () => {
    const result = buildReviewLines(cartItems, [
      {
        houseItemId: "hi-1",
        serviceId: "svc-1",
        itemId: "item-1",
        fabricId: "fab-1",
        quantity: 2,
        unitPrice: 3500,
        lineTotal: 7000,
      },
      {
        houseItemId: "hi-2",
        serviceId: "svc-2",
        itemId: "item-2",
        fabricId: "fab-2",
        quantity: 1,
        unitPrice: 2500,
        lineTotal: 2500,
      },
    ]);

    expect(result.isComplete).toBe(true);
    expect(result.lines).toEqual([
      {
        key: "svc-1:item-1:fab-1",
        quantity: 2,
        itemName: "Chemise",
        serviceName: "Lavage",
        fabricName: "Coton",
        unitPrice: 3500,
        lineTotal: 7000,
      },
      {
        key: "svc-2:item-2:fab-2",
        quantity: 1,
        itemName: "Pantalon",
        serviceName: "Repassage",
        fabricName: "Lin",
        unitPrice: 2500,
        lineTotal: 2500,
      },
    ]);
  });

  it("flags isComplete as false and excludes lines missing from server estimate", () => {
    const result = buildReviewLines(cartItems, [
      {
        houseItemId: "hi-1",
        serviceId: "svc-1",
        itemId: "item-1",
        fabricId: "fab-1",
        quantity: 2,
        unitPrice: 3500,
        lineTotal: 7000,
      },
    ]);

    expect(result.isComplete).toBe(false);
    expect(result.lines).toHaveLength(1);
    expect(result.lines[0]?.key).toBe("svc-1:item-1:fab-1");
  });

  it("flags isComplete as false for empty cart", () => {
    const result = buildReviewLines([], []);
    expect(result).toEqual({ lines: [], isComplete: false });
  });
});
