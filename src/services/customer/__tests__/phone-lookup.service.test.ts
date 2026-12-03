import { beforeEach, describe, expect, it, vi } from "vitest";

const { mockFindCustomerByNationalPhone } = vi.hoisted(() => ({
  mockFindCustomerByNationalPhone: vi.fn(),
}));

vi.mock("@/dal", () => ({
  findCustomerByNationalPhone: mockFindCustomerByNationalPhone,
}));

import { resolveCustomerByPhone } from "../phone-lookup.service";

describe("resolveCustomerByPhone", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("extracts first name from multi-word customer name", async () => {
    mockFindCustomerByNationalPhone.mockResolvedValueOnce({
      id: "usr_1",
      name: "  Jean-Luc   Birindwa  ",
      isGuest: false,
    });

    const res = await resolveCustomerByPhone("+243 99 123 4567");

    expect(mockFindCustomerByNationalPhone).toHaveBeenCalledWith("991234567");
    expect(res).toEqual({
      ok: true,
      value: { id: "usr_1", firstName: "Jean-Luc", isGuest: false },
    });
  });

  it("returns firstName: null for placeholder guest names", async () => {
    mockFindCustomerByNationalPhone.mockResolvedValueOnce({
      id: "usr_guest_1",
      name: "Client Invité",
      isGuest: true,
    });
    const res1 = await resolveCustomerByPhone("0991234567");
    expect(res1).toEqual({
      ok: true,
      value: { id: "usr_guest_1", firstName: null, isGuest: true },
    });

    mockFindCustomerByNationalPhone.mockResolvedValueOnce({
      id: "usr_guest_2",
      name: "client manuel",
      isGuest: true,
    });
    const res2 = await resolveCustomerByPhone("0991234567");
    expect(res2).toEqual({
      ok: true,
      value: { id: "usr_guest_2", firstName: null, isGuest: true },
    });
  });

  it("returns null without querying DAL for invalid DRC phone numbers", async () => {
    const res = await resolveCustomerByPhone("12345");
    expect(res).toEqual({ ok: true, value: null });
    expect(mockFindCustomerByNationalPhone).not.toHaveBeenCalled();
  });

  it("returns null when DAL finds no matching user", async () => {
    mockFindCustomerByNationalPhone.mockResolvedValueOnce(null);
    const res = await resolveCustomerByPhone("0812345678");
    expect(mockFindCustomerByNationalPhone).toHaveBeenCalledWith("812345678");
    expect(res).toEqual({ ok: true, value: null });
  });
});
