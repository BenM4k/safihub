import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  buildHousesFilterUrl,
  parseHousesSearchParams,
} from "@/lib/houses-query";
import { resolvePublicErrorKey } from "@/lib/errors/public-error-keys";
import { coverageRequestSchema } from "@/services/coverage/customer-coverage.service";
import { partnerApplicationSchema } from "@/lib/validations/partner-application.schema";
import { evaluateTodayOpeningStatus } from "@/dal/customer-houses.dal";
import {
  clearRateLimitStore,
  rateLimitCoverageRequest,
  rateLimitCoverageRequestByIp,
  rateLimitNearbySearch,
} from "@/services/abuse/rate-limiter";
import { verifyTurnstileToken } from "@/services/abuse/turnstile.service";

const VALID_UUID = "11111111-1111-4111-8111-111111111111";

describe("Public Phase 3 Discovery, Coverage & Partner Apply", () => {
  beforeEach(() => {
    clearRateLimitStore();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  describe("parseHousesSearchParams & buildHousesFilterUrl", () => {
    it("parses valid parameters and quantizes coordinates to 3 decimals", () => {
      const parsed = parseHousesSearchParams({
        query: "  Pressing Ibanda  ",
        neighborhoodId: VALID_UUID,
        service: "lavage-repassage",
        openNow: "1",
        maxTurnaround: "24",
        maxMinOrder: "15000",
        lat: "-2.508345",
        lng: "28.860812",
        radiusKm: "5",
        sort: "rating",
      });

      expect(parsed).toEqual({
        query: "Pressing Ibanda",
        neighborhoodId: VALID_UUID,
        serviceSlug: "lavage-repassage",
        openNow: true,
        maxTurnaround: 24,
        maxMinOrder: 15000,
        lat: -2.508,
        lng: 28.861,
        radiusKm: 5,
        sort: "rating",
      });
    });

    it("strips invalid UUIDs, invalid slugs, unbounded numbers, and truncates long queries", () => {
      const parsed = parseHousesSearchParams({
        query: "a".repeat(200),
        neighborhoodId: "not-a-uuid",
        service: "INVALID SLUG!!",
        openNow: "true",
        maxTurnaround: "-5",
        maxMinOrder: "999999999",
        lat: "99",
        lng: "28.86",
        radiusKm: "999",
        sort: "hacked",
      });

      expect(parsed.query).toHaveLength(80);
      expect(parsed.neighborhoodId).toBeUndefined();
      expect(parsed.serviceSlug).toBeUndefined();
      expect(parsed.openNow).toBeUndefined();
      expect(parsed.maxTurnaround).toBeUndefined();
      expect(parsed.maxMinOrder).toBeUndefined();
      expect(parsed.lat).toBeUndefined();
      expect(parsed.lng).toBeUndefined();
      expect(parsed.radiusKm).toBeUndefined();
      expect(parsed.sort).toBeUndefined();
    });

    it("builds clean filter URLs and omits default sort", () => {
      const url = buildHousesFilterUrl("sort=price&openNow=1", {
        sort: "recommended",
        query: "Muhumba",
      });
      expect(url).toBe("/houses?openNow=1&query=Muhumba");
    });
  });

  describe("evaluateTodayOpeningStatus structured status", () => {
    const bukavuNow = {
      year: 2026,
      month: 6,
      day: 15,
      hours: 10,
      minutes: 30,
      dateString: "2026-06-15",
      weekday: 1,
      timeString: "10:30",
      minutesSinceMidnight: 630,
    };

    it("returns paused_or_closed when paused", () => {
      const res = evaluateTodayOpeningStatus({
        isPaused: true,
        todaySegments: [{ opensAt: "08:00:00", closesAt: "18:00:00" }],
        closures: [],
        bukavuNow,
      });
      expect(res.isOpenNow).toBe(false);
      expect(res.todayHoursStatus).toBe("paused_or_closed");
    });

    it("returns closed_today when no segments exist", () => {
      const res = evaluateTodayOpeningStatus({
        isPaused: false,
        todaySegments: [],
        closures: [],
        bukavuNow,
      });
      expect(res.isOpenNow).toBe(false);
      expect(res.todayHoursStatus).toBe("closed_today");
    });

    it("returns open_segments and computes open state accurately", () => {
      const res = evaluateTodayOpeningStatus({
        isPaused: false,
        todaySegments: [{ opensAt: "08:00:00", closesAt: "18:00:00" }],
        closures: [],
        bukavuNow,
      });
      expect(res.isOpenNow).toBe(true);
      expect(res.todayHoursStatus).toBe("open_segments");
      expect(res.todayHoursText).toBe("08:00 - 18:00");
    });
  });

  describe("Coverage & Partner Application Zod validation", () => {
    it("validates coverage request phone and UUID / text neighborhood", () => {
      expect(
        coverageRequestSchema.safeParse({
          phone: "+243 999 000 123",
          neighborhoodId: VALID_UUID,
        }).success
      ).toBe(true);

      expect(
        coverageRequestSchema.safeParse({
          phone: "abc",
          neighborhoodId: VALID_UUID,
        }).success
      ).toBe(false);

      expect(
        coverageRequestSchema.safeParse({
          phone: "+243999000123",
          neighborhoodId: "not-a-uuid",
        }).success
      ).toBe(false);

      expect(
        coverageRequestSchema.safeParse({
          phone: "+243999000123",
          neighborhoodText: "Avenue Patrice Lumumba",
        }).success
      ).toBe(true);
    });

    it("enforces max length and UUID bounds on partnerApplicationSchema", () => {
      expect(
        partnerApplicationSchema.safeParse({
          houseName: "Pressing Lac Kivu",
          contactName: "Jean Bosco",
          phone: "+243 999 123 456",
          email: "bosco@safihub.cd",
          neighborhoodId: VALID_UUID,
          message: "Disponible 6j/7",
        }).success
      ).toBe(true);

      expect(
        partnerApplicationSchema.safeParse({
          houseName: "A".repeat(121),
          contactName: "Jean Bosco",
          phone: "+243 999 123 456",
          email: "bosco@safihub.cd",
          neighborhoodId: VALID_UUID,
        }).success
      ).toBe(false);

      expect(
        partnerApplicationSchema.safeParse({
          houseName: "Pressing Lac Kivu",
          contactName: "Jean Bosco",
          phone: "+243 999 123 456",
          email: "bosco@safihub.cd",
          neighborhoodId: "bad-uuid",
        }).success
      ).toBe(false);
    });
  });

  describe("Coverage & Nearby Search rate limits", () => {
    it("throttles coverage requests after 5 attempts per IP + phone", async () => {
      for (let i = 0; i < 5; i++) {
        expect(
          (await rateLimitCoverageRequest("198.51.100.1", "+243999000111"))
            .allowed
        ).toBe(true);
      }
      expect(
        (await rateLimitCoverageRequest("198.51.100.1", "+243999000111"))
          .allowed
      ).toBe(false);
    });

    it("throttles aggregate coverage requests per IP after 20 attempts", async () => {
      for (let i = 0; i < 20; i++) {
        expect(
          (await rateLimitCoverageRequestByIp("198.51.100.9")).allowed
        ).toBe(true);
      }
      expect(
        (await rateLimitCoverageRequestByIp("198.51.100.9")).allowed
      ).toBe(false);
    });

    it("throttles nearby searches after 30 attempts per IP", async () => {
      for (let i = 0; i < 30; i++) {
        expect((await rateLimitNearbySearch("198.51.100.2")).allowed).toBe(
          true
        );
      }
      expect((await rateLimitNearbySearch("198.51.100.2")).allowed).toBe(false);
    });
  });

  describe("Cloudflare Turnstile server-side siteverify", () => {
    it("accepts valid token with matching action and allowed hostname, and rejects replays/mismatches", async () => {
      const okFetch = async () =>
        new Response(
          JSON.stringify({
            success: true,
            action: "coverage-request",
            hostname: "safihub.online",
          }),
          { status: 200 }
        );

      const validRes = await verifyTurnstileToken({
        token: "valid-token",
        remoteIp: "198.51.100.5",
        expectedAction: "coverage-request",
        secretKeyOverride: "secret-key",
        allowedHostnamesOverride: ["safihub.online"],
        fetchImpl: okFetch as unknown as typeof fetch,
        forceVerify: true,
      });
      expect(validRes.ok).toBe(true);

      const missingRes = await verifyTurnstileToken({
        token: "",
        secretKeyOverride: "secret-key",
        fetchImpl: okFetch as unknown as typeof fetch,
        forceVerify: true,
      });
      expect(missingRes.ok).toBe(false);

      const wrongAction = await verifyTurnstileToken({
        token: "valid-token",
        expectedAction: "partner-apply",
        secretKeyOverride: "secret-key",
        allowedHostnamesOverride: ["safihub.online"],
        fetchImpl: okFetch as unknown as typeof fetch,
        forceVerify: true,
      });
      expect(wrongAction.ok).toBe(false);

      const wrongHost = await verifyTurnstileToken({
        token: "valid-token",
        expectedAction: "coverage-request",
        secretKeyOverride: "secret-key",
        allowedHostnamesOverride: ["other.example"],
        fetchImpl: okFetch as unknown as typeof fetch,
        forceVerify: true,
      });
      expect(wrongHost.ok).toBe(false);

      const replayFetch = async () =>
        new Response(
          JSON.stringify({
            success: false,
            "error-codes": ["timeout-or-duplicate"],
          }),
          { status: 200 }
        );

      const replayRes = await verifyTurnstileToken({
        token: "replayed-token",
        expectedAction: "coverage-request",
        secretKeyOverride: "secret-key",
        allowedHostnamesOverride: ["safihub.online"],
        fetchImpl: replayFetch as unknown as typeof fetch,
        forceVerify: true,
      });
      expect(replayRes.ok).toBe(false);
    });

    it("fails closed in production when TURNSTILE_SECRET_KEY is missing", async () => {
      vi.stubEnv("NODE_ENV", "production");
      vi.stubEnv("TURNSTILE_SECRET_KEY", "");

      const res = await verifyTurnstileToken({
        token: "any-token",
        expectedAction: "coverage-request",
      });
      expect(res.ok).toBe(false);
      if (!res.ok) {
        expect(res.error).toBe("CAPTCHA_VERIFICATION_FAILED");
      }
    });
  });

  describe("Review & Location structured error code resolution", () => {
    it("maps domain codes to localized errors namespace keys", () => {
      expect(resolvePublicErrorKey("ORDER_NOT_DELIVERED")).toBe(
        "orderNotDelivered"
      );
      expect(resolvePublicErrorKey("DUPLICATE_REVIEW")).toBe("duplicateReview");
      expect(resolvePublicErrorKey("DUPLICATE_REVIEW_REPLY")).toBe(
        "duplicateReviewReply"
      );
      expect(resolvePublicErrorKey("MODERATION_REASON_REQUIRED")).toBe(
        "moderationReasonRequired"
      );
      expect(resolvePublicErrorKey("NOT_FOUND")).toBe("notFoundTitle");
      expect(resolvePublicErrorKey("SERVICE_UNAVAILABLE")).toBe(
        "serviceUnavailable"
      );
    });
  });
});
