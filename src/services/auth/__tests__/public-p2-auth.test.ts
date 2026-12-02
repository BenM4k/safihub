import { existsSync } from "node:fs";
import path from "node:path";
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
import { resolvePasskeyAddErrorKey } from "@/components/auth/passkey-error";
import {
  resolveSidebarVariant,
  VARIANT_MEDIA,
} from "@/components/auth/auth-sidebar";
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

    it("maps WebAuthn and Better Auth registration errors to specific localized keys", () => {
      expect(
        resolvePasskeyAddErrorKey({
          code: "ERROR_AUTHENTICATOR_PREVIOUSLY_REGISTERED",
        })
      ).toBe("alreadyRegistered");
      expect(
        resolvePasskeyAddErrorKey({
          code: "ERROR_PASSTHROUGH_SEE_CAUSE_PROPERTY",
          message: "The operation either timed out or was not allowed.",
        })
      ).toBe("cancelled");
      expect(
        resolvePasskeyAddErrorKey({
          code: "ERROR_INVALID_RP_ID",
          message: 'The RP ID "localhost" is invalid for this domain',
        })
      ).toBe("invalidDomain");
      expect(resolvePasskeyAddErrorKey({ status: 401 })).toBe(
        "sessionRequired"
      );
      expect(resolvePasskeyAddErrorKey({ status: 429 })).toBe("rateLimited");
      expect(resolvePasskeyAddErrorKey({ code: "UNKNOWN_ERROR" })).toBe(
        "addError"
      );
    });
  });

  describe("AuthSidebar route-specific full-height photography", () => {
    it("resolves distinct auth routes to existing public image assets", () => {
      expect(resolveSidebarVariant("/login")).toBe("login");
      expect(resolveSidebarVariant("/register")).toBe("register");
      expect(resolveSidebarVariant("/forgot-password")).toBe("forgotPassword");
      expect(resolveSidebarVariant("/reset-password")).toBe("resetPassword");
      expect(resolveSidebarVariant("/verify-email")).toBe("verifyEmail");

      const coreImages = new Set([
        VARIANT_MEDIA.login.src,
        VARIANT_MEDIA.register.src,
        VARIANT_MEDIA.forgotPassword.src,
        VARIANT_MEDIA.resetPassword.src,
      ]);
      expect(coreImages.size).toBe(4);

      for (const { src } of Object.values(VARIANT_MEDIA)) {
        const assetPath = path.join(process.cwd(), "public", src);
        expect(existsSync(assetPath)).toBe(true);
      }
    });
  });
});
