// @vitest-environment jsdom

import "@/test/ui-sdk-setup";
import { NextIntlClientProvider } from "next-intl";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import enMessages from "../../../../messages/en.json";
import { PhoneAccountMatch } from "../phone-account-match";
import type { PhoneAccountMatchState } from "../use-phone-account-lookup";

function renderMatch(match?: PhoneAccountMatchState) {
  return render(
    <NextIntlClientProvider locale="en" messages={enMessages}>
      <PhoneAccountMatch match={match} />
    </NextIntlClientProvider>
  );
}

describe("PhoneAccountMatch", () => {
  it("renders matched notice with polite role='status' and first name", () => {
    renderMatch({ status: "matched", firstName: "Jean" });

    const statusNode = screen.getByRole("status");
    expect(statusNode).toBeTruthy();
    expect(statusNode.textContent).toContain("Welcome back, Jean!");
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("renders fallback matched message when firstName is null", () => {
    renderMatch({ status: "matched", firstName: null });

    const statusNode = screen.getByRole("status");
    expect(statusNode.textContent).toContain(
      "This number is already linked to an account."
    );
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("renders checking notice inside aria-live='polite' wrapper", () => {
    const { container } = renderMatch({ status: "checking", firstName: null });

    const liveRegion = container.querySelector('[aria-live="polite"]');
    expect(liveRegion).toBeTruthy();
    expect(liveRegion?.textContent).toContain("Checking");
  });
});
