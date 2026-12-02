import { beforeEach, describe, expect, it, vi } from "vitest";
import { toSafeRelativePath } from "@/lib/safe-redirect";
import {
  BUKAVU_TIMEZONE,
  formatBukavuDate,
  formatBukavuDateTime,
  formatBukavuTime,
  formatCdf,
} from "@/lib/format/locale-format";
import { pickLocalizedName } from "@/lib/catalog-name";
import {
  PUBLIC_ERROR_CODE_TO_KEY,
  resolvePublicErrorKey,
} from "@/lib/errors/public-error-keys";
import { GLOBAL_ERROR_MESSAGES } from "@/lib/i18n/global-error-messages";
import {
  buildRootClientMessages,
  ROOT_STRIPPED_CLIENT_NAMESPACES,
} from "@/lib/i18n/scoped-intl-provider";
import {
  clearRateLimitStore,
  rateLimitCoverageRequest,
  rateLimitNearbySearch,
  rateLimitPasswordReset,
  rateLimitTrackingMutation,
} from "@/services/abuse/rate-limiter";
import frMessages from "../../../messages/fr.json";
import enMessages from "../../../messages/en.json";
import swMessages from "../../../messages/sw.json";

vi.mock("server-only", () => ({}));

import { isTrackingTokenMatch } from "@/services/order/customer-order.service";

describe("Public Phase 1 Shared Foundation", () => {
  beforeEach(() => {
    clearRateLimitStore();
  });

  describe("toSafeRelativePath", () => {
    it("allows safe same-origin relative paths with query strings and hashes", () => {
      expect(toSafeRelativePath("/orders")).toBe("/orders");
      expect(toSafeRelativePath("/houses?q=ibanda&page=2#results")).toBe(
        "/houses?q=ibanda&page=2#results"
      );
      expect(toSafeRelativePath(["/account", "/other"])).toBe("/account");
    });

    it("rejects open redirects, protocol-relative URLs, backslashes, and control chars", () => {
      expect(toSafeRelativePath("//evil.com/phish")).toBe("/");
      expect(toSafeRelativePath("/\\evil.com")).toBe("/");
      expect(toSafeRelativePath("https://evil.com/login")).toBe("/");
      expect(toSafeRelativePath("javascript:alert(1)")).toBe("/");
      expect(toSafeRelativePath("/orders\r\nSet-Cookie: a=1")).toBe("/");
      expect(toSafeRelativePath(undefined, "/houses")).toBe("/houses");
      expect(toSafeRelativePath("", "/houses")).toBe("/houses");
    });
  });

  describe("Bukavu locale formatters", () => {
    it("formats UTC dates in Africa/Lubumbashi (UTC+2) across locales", () => {
      expect(BUKAVU_TIMEZONE).toBe("Africa/Lubumbashi");
      // 2026-06-15T22:30:00Z is 2026-06-16 00:30 in Bukavu (UTC+2)
      const utcDate = new Date("2026-06-15T22:30:00Z");

      const frTime = formatBukavuTime(utcDate, "fr");
      const enDate = formatBukavuDate(utcDate, "en");
      const swDateTime = formatBukavuDateTime(utcDate, "sw");

      expect(frTime).toContain("00:30");
      expect(enDate).toContain("16");
      expect(swDateTime).toContain("16");
      expect(formatBukavuDate(utcDate, "en", { dateStyle: "medium" })).toContain(
        "16"
      );
      expect(formatBukavuTime(utcDate, "fr", { timeStyle: "short" })).toContain(
        "00:30"
      );
      expect(
        formatBukavuDateTime(utcDate, "en", {
          dateStyle: "short",
          timeStyle: "short",
        })
      ).toContain("16");
      expect(formatBukavuDate(null, "fr")).toBe("—");
      expect(formatBukavuDate("not-a-date", "en")).toBe("—");
    });

    it("formats CDF integers cleanly without decimals", () => {
      expect(formatCdf(25000, "en")).toBe("25,000 CDF");
      expect(formatCdf(0, "fr")).toBe("0 CDF");
      expect(formatCdf(undefined, "sw")).toBe("0 CDF");
    });
  });

  describe("pickLocalizedName", () => {
    it("selects Swahili for sw locale and falls back to French cleanly", () => {
      const item = { nameFr: "Chemise", nameSw: "Shati" };
      expect(pickLocalizedName(item, "sw")).toBe("Shati");
      expect(pickLocalizedName(item, "sw-CD")).toBe("Shati");
      expect(pickLocalizedName(item, "fr")).toBe("Chemise");
      expect(pickLocalizedName(item, "en")).toBe("Chemise");
      expect(pickLocalizedName({ nameFr: "Chemise", nameSw: "" }, "sw")).toBe(
        "Chemise"
      );
      expect(
        pickLocalizedName({ nameFr: null, nameSw: null }, "fr", "Article")
      ).toBe("Article");
    });
  });

  describe("resolvePublicErrorKey & i18n parity", () => {
    it("maps structured public error codes and hides unknown raw strings", () => {
      for (const [code, key] of Object.entries(PUBLIC_ERROR_CODE_TO_KEY)) {
        expect(resolvePublicErrorKey(code)).toBe(key);
        expect(key in frMessages.errors).toBe(true);
        expect(key in enMessages.errors).toBe(true);
        expect(key in swMessages.errors).toBe(true);
      }

      expect(
        resolvePublicErrorKey("DrizzleQueryError: invalid input syntax for uuid")
      ).toBe("generic");
      expect(resolvePublicErrorKey("toString")).toBe("generic");
      expect(resolvePublicErrorKey("__proto__")).toBe("generic");
      expect(resolvePublicErrorKey("constructor")).toBe("generic");
      expect(resolvePublicErrorKey("valueOf", "networkError")).toBe(
        "networkError"
      );
      expect(resolvePublicErrorKey(null)).toBe("generic");
    });

    it("keeps GLOBAL_ERROR_MESSAGES in parity with messages/{fr,en,sw}.json", () => {
      const dicts = { fr: frMessages, en: enMessages, sw: swMessages } as const;
      for (const locale of ["fr", "en", "sw"] as const) {
        for (const [key, value] of Object.entries(GLOBAL_ERROR_MESSAGES[locale])) {
          expect(value).toBe(
            dicts[locale].errors[key as keyof typeof dicts.fr.errors]
          );
        }
      }
    });

    it("includes auth.showPassword and auth.hidePassword in all 3 locales", () => {
      for (const dict of [frMessages, enMessages, swMessages]) {
        expect(dict.auth.showPassword).toBeTruthy();
        expect(dict.auth.hidePassword).toBeTruthy();
      }
    });
  });

  describe("buildRootClientMessages", () => {
    it("strips portal & route-scoped namespaces from root client payload", () => {
      const stripped = buildRootClientMessages(
        frMessages as unknown as Record<string, unknown>
      );
      for (const ns of ROOT_STRIPPED_CLIENT_NAMESPACES) {
        expect(ns in stripped).toBe(false);
      }
      expect("nav" in stripped).toBe(true);
      expect("errors" in stripped).toBe(true);
      expect("common" in stripped).toBe(true);
      expect("auth" in stripped).toBe(true);
    });
  });

  describe("isTrackingTokenMatch", () => {
    it("matches identical tokens and rejects mismatched tokens or lengths safely", () => {
      expect(isTrackingTokenMatch("tok_abc123", "tok_abc123")).toBe(true);
      expect(isTrackingTokenMatch("tok_abc123", "tok_abc124")).toBe(false);
      expect(isTrackingTokenMatch("tok_abc123", "short")).toBe(false);
      expect(isTrackingTokenMatch(null, "tok_abc123")).toBe(false);
      expect(isTrackingTokenMatch("tok_abc123", "")).toBe(false);
    });
  });

  describe("Public rate limiters", () => {
    it("enforces sliding window budgets for password reset, coverage, tracking, and nearby search", async () => {
      for (let i = 0; i < 5; i++) {
        expect((await rateLimitPasswordReset("1.2.3.4", "a@b.cd")).allowed).toBe(
          true
        );
      }
      expect((await rateLimitPasswordReset("1.2.3.4", "a@b.cd")).allowed).toBe(
        false
      );

      for (let i = 0; i < 5; i++) {
        expect(
          (await rateLimitCoverageRequest("1.2.3.4", "+243990000001")).allowed
        ).toBe(true);
      }
      expect(
        (await rateLimitCoverageRequest("1.2.3.4", "+243990000001")).allowed
      ).toBe(false);

      for (let i = 0; i < 10; i++) {
        expect(
          (await rateLimitTrackingMutation("1.2.3.4", "tok-1")).allowed
        ).toBe(true);
      }
      expect(
        (await rateLimitTrackingMutation("1.2.3.4", "tok-1")).allowed
      ).toBe(false);

      for (let i = 0; i < 30; i++) {
        expect((await rateLimitNearbySearch("1.2.3.4")).allowed).toBe(true);
      }
      expect((await rateLimitNearbySearch("1.2.3.4")).allowed).toBe(false);
    });
  });
});
