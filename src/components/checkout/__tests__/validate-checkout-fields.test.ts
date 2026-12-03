import { describe, expect, it } from "vitest";
import { validateCheckoutFields } from "../validate-checkout-fields";

const VALID_SLOT = {
  start: new Date("2026-06-15T08:00:00.000Z"),
  end: new Date("2026-06-15T10:00:00.000Z"),
};

describe("validateCheckoutFields", () => {
  it("returns selectSlotError when slot is missing", () => {
    expect(
      validateCheckoutFields({
        selectedSlot: null,
        neighborhoodId: "n-1",
        landmark: "Avenue Lumumba",
        phone: "0991234567",
      })
    ).toBe("selectSlotError");
  });

  it("returns selectNeighborhoodError when neighborhood is empty", () => {
    expect(
      validateCheckoutFields({
        selectedSlot: VALID_SLOT,
        neighborhoodId: "",
        landmark: "Avenue Lumumba",
        phone: "0991234567",
      })
    ).toBe("selectNeighborhoodError");
  });

  it("returns landmarkError when landmark is blank", () => {
    expect(
      validateCheckoutFields({
        selectedSlot: VALID_SLOT,
        neighborhoodId: "n-1",
        landmark: "   ",
        phone: "0991234567",
      })
    ).toBe("landmarkError");
  });

  it("returns phoneError when phone is blank", () => {
    expect(
      validateCheckoutFields({
        selectedSlot: VALID_SLOT,
        neighborhoodId: "n-1",
        landmark: "Avenue Lumumba",
        phone: "   ",
      })
    ).toBe("phoneError");
  });

  it("returns null when all required fields are present", () => {
    expect(
      validateCheckoutFields({
        selectedSlot: VALID_SLOT,
        neighborhoodId: "n-1",
        landmark: "Avenue Lumumba",
        phone: "0991234567",
      })
    ).toBeNull();
  });
});
