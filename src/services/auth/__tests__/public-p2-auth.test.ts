import { beforeEach, describe, expect, it } from "vitest";
import {
  extractBetterAuthErrorCode,
  isAuthErrorCode,
  resolveAuthErrorKey,
} from "@/lib/errors/auth-errors";
import {
  evaluateFiveRulePassword,
  isFiveRulePasswordValid,
} from "@/components/auth/register-form/password-criteria";
import { getRoleDefaultRedirect } from "@/services/auth/guards";
import { extractClientIp } from "@/services/auth/auth.service";
import { toSafeRelativePath } from "@/lib/safe-redirect";
import {
  clearLoginRateLimit,
  clearRateLimitStore,
  rateLimitLogin,
  rateLimitPasswordReset,
} from "@/services/abuse/rate-limiter";
import { schema } from "@/dal/db";
import { authClient } from "@/services/auth/auth-client";

describe("Public Phase 2 Auth & Passkey Hardening", () => {
  beforeEach(() => {
    clearRateLimitStore();
  });

  describe("Better Auth error code mapping", () => {
    it("extracts structured error.body.code and direct error.code", () => {
      expect(
        extractBetterAuthErrorCode({
          body: { code: "INVALID_EMAIL_OR_PASSWORD" },
        })
      ).toBe("INVALID_EMAIL_OR_PASSWORD");
      expect(extractBetterAuthErrorCode({ code: "PASSKEY_NOT_FOUND" })).toBe(
        "PASSKEY_NOT_FOUND"
      );
      expect(extractBetterAuthErrorCode(null)).toBeNull();
      expect(extractBetterAuthErrorCode("plain string")).toBeNull();
    });

    it("maps structured Better Auth codes and trailing-period legacy messages", () => {
      expect(resolveAuthErrorKey("INVALID_EMAIL_OR_PASSWORD")).toBe(
        "invalidCredentials"
      );
      expect(resolveAuthErrorKey("Invalid email or password.")).toBe(
        "invalidCredentials"
      );
      expect(resolveAuthErrorKey("Invalid email or password")).toBe(
        "invalidCredentials"
      );
      expect(resolveAuthErrorKey("EMAIL_NOT_VERIFIED")).toBe(
        "emailNotVerified"
      );
      expect(resolveAuthErrorKey("BANNED_USER")).toBe("accountBlocked");
      expect(resolveAuthErrorKey("USER_ALREADY_EXISTS")).toBe(
        "registrationFailed"
      );
      expect(resolveAuthErrorKey("INVALID_TOKEN")).toBe(
        "invalidVerificationToken"
      );
      expect(resolveAuthErrorKey("PASSKEY_NOT_FOUND")).toBe("passkeyFailed");
      expect(resolveAuthErrorKey("TOO_MANY_REQUESTS")).toBe("rateLimited");
      expect(resolveAuthErrorKey("MISSING_RESPONSE")).toBe("captchaFailed");
      expect(resolveAuthErrorKey("VERIFICATION_FAILED")).toBe("captchaFailed");
      expect(resolveAuthErrorKey("CAPTCHA_VERIFICATION_FAILED")).toBe(
        "captchaFailed"
      );
    });

    it("ignores Object.prototype properties and falls back safely", () => {
      expect(isAuthErrorCode("toString")).toBe(false);
      expect(isAuthErrorCode("__proto__")).toBe(false);
      expect(isAuthErrorCode("constructor")).toBe(false);
      expect(resolveAuthErrorKey("toString", "invalidCredentials")).toBe(
        "invalidCredentials"
      );
      expect(resolveAuthErrorKey("__proto__", "registrationFailed")).toBe(
        "registrationFailed"
      );
      expect(
        resolveAuthErrorKey("SOME_UNCLASSIFIED_ERROR", "resetRequestFailed")
      ).toBe("resetRequestFailed");
      expect(resolveAuthErrorKey("RATE_LIMITED", "resetRequestFailed")).toBe(
        "rateLimited"
      );
    });
  });

  describe("extractClientIp edge-header hardening", () => {
    it("ignores spoofable x-forwarded-for and reads trusted edge-overwritten headers", () => {
      const spoofed = new Headers({ "x-forwarded-for": "1.2.3.4, 5.6.7.8" });
      expect(extractClientIp(spoofed)).toBeUndefined();

      const cf = new Headers({
        "x-forwarded-for": "1.2.3.4",
        "cf-connecting-ip": "198.51.100.10",
      });
      expect(extractClientIp(cf)).toBe("198.51.100.10");

      const vercel = new Headers({
        "x-vercel-forwarded-for": "203.0.113.42",
      });
      expect(extractClientIp(vercel)).toBe("203.0.113.42");
    });
  });

  describe("Unified 5-rule password policy", () => {
    it("accepts passwords meeting all 5 rules and rejects partial ones", () => {
      expect(
        isFiveRulePasswordValid(evaluateFiveRulePassword("SafiHub2026!"))
      ).toBe(true);
      expect(
        isFiveRulePasswordValid(evaluateFiveRulePassword("safihub2026!"))
      ).toBe(false); // missing uppercase
      expect(
        isFiveRulePasswordValid(evaluateFiveRulePassword("SAFIHUB2026!"))
      ).toBe(false); // missing lowercase
      expect(
        isFiveRulePasswordValid(evaluateFiveRulePassword("SafiHubOnly!"))
      ).toBe(false); // missing digit
      expect(
        isFiveRulePasswordValid(evaluateFiveRulePassword("SafiHub2026"))
      ).toBe(false); // missing special
      expect(isFiveRulePasswordValid(evaluateFiveRulePassword("Sa1!"))).toBe(
        false
      ); // too short
    });
  });

  describe("Role default redirects & safe callbacks", () => {
    it("routes each role to its canonical home", () => {
      expect(getRoleDefaultRedirect("admin")).toBe("/admin/dispatch");
      expect(getRoleDefaultRedirect("courier")).toBe("/courier");
      expect(getRoleDefaultRedirect("house")).toBe("/partner");
      expect(getRoleDefaultRedirect("customer")).toBe("/houses");
    });

    it("honors safe relative callbacks and rejects external redirects", () => {
      expect(toSafeRelativePath("/checkout?step=2", "/houses")).toBe(
        "/checkout?step=2"
      );
      expect(toSafeRelativePath("//evil.example/steal", "/houses")).toBe(
        "/houses"
      );
      expect(toSafeRelativePath("https://evil.example", "/houses")).toBe(
        "/houses"
      );
    });
  });

  describe("IP-scoped auth rate limiters", () => {
    it("enforces login attempts per IP+email and clears on successful login", async () => {
      for (let i = 0; i < 5; i++) {
        expect((await rateLimitLogin("user@safihub.cd", "10.0.0.1")).allowed).toBe(
          true
        );
      }
      expect((await rateLimitLogin("user@safihub.cd", "10.0.0.1")).allowed).toBe(
        false
      );
      // Different IP is isolated
      expect((await rateLimitLogin("user@safihub.cd", "10.0.0.2")).allowed).toBe(
        true
      );

      await clearLoginRateLimit("user@safihub.cd", "10.0.0.1");
      expect((await rateLimitLogin("user@safihub.cd", "10.0.0.1")).allowed).toBe(
        true
      );
    });

    it("enforces password reset rate limit per IP+email", async () => {
      for (let i = 0; i < 5; i++) {
        expect(
          (await rateLimitPasswordReset("10.0.0.5", "reset@safihub.cd")).allowed
        ).toBe(true);
      }
      expect(
        (await rateLimitPasswordReset("10.0.0.5", "reset@safihub.cd")).allowed
      ).toBe(false);
    });
  });

  describe("Passkey plugin & Drizzle schema integration", () => {
    it("defines the passkey table in Drizzle schema with required WebAuthn columns", () => {
      expect(schema.passkey).toBeDefined();
      expect(schema.passkey.credentialID).toBeDefined();
      expect(schema.passkey.publicKey).toBeDefined();
      expect(schema.passkey.userId).toBeDefined();
      expect(schema.passkey.counter).toBeDefined();
      expect(schema.passkey.deviceType).toBeDefined();
      expect(schema.passkey.backedUp).toBeDefined();
      expect(schema.passkey.aaguid).toBeDefined();
    });

    it("exposes passkey methods on the client Better Auth instance", () => {
      expect(typeof authClient.signIn.passkey).toBe("function");
      expect(typeof authClient.passkey.addPasskey).toBe("function");
      expect(typeof authClient.passkey.listUserPasskeys).toBe("function");
      expect(typeof authClient.passkey.deletePasskey).toBe("function");
    });
  });
});
