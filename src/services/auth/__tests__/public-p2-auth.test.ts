import crypto from "node:crypto";
import { existsSync } from "node:fs";
import path from "node:path";
import { beforeEach, describe, expect, it } from "vitest";
import { betterAuth } from "better-auth";
import { memoryAdapter } from "better-auth/adapters/memory";
import { passkey } from "@better-auth/passkey";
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
import {
  getWwwSiblingOrigin,
  resolveAuthBaseOrigin,
  resolvePasskeyOrigins,
  resolvePasskeyRpId,
  resolveTrustedOrigins,
} from "@/services/auth/auth-origins";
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
      expect(
        resolvePasskeyAddErrorKey({
          code: "INVALID_ORIGIN",
          status: 403,
        })
      ).toBe("invalidDomain");
      expect(
        resolvePasskeyAddErrorKey({
          body: { code: "MISSING_OR_NULL_ORIGIN" },
          status: 403,
        })
      ).toBe("invalidDomain");
      expect(
        resolvePasskeyAddErrorKey({
          body: { code: "CHALLENGE_NOT_FOUND" },
          status: 400,
        })
      ).toBe("challengeExpired");
      expect(resolvePasskeyAddErrorKey({ code: "UNKNOWN_ERROR" })).toBe(
        "addError"
      );
    });

    it("resolves www/apex siblings, Vercel preview URLs, RP IDs, and dev localhost origins", () => {
      expect(getWwwSiblingOrigin("https://safihub.cd")).toBe(
        "https://www.safihub.cd"
      );
      expect(getWwwSiblingOrigin("https://www.safihub.cd")).toBe(
        "https://safihub.cd"
      );
      expect(getWwwSiblingOrigin("http://localhost:3000")).toBeNull();
      expect(getWwwSiblingOrigin("https://preview-123.vercel.app")).toBeNull();

      const prodApexEnv = {
        NODE_ENV: "production",
        BETTER_AUTH_URL: "https://safihub.cd",
      };
      const prodApexBase = resolveAuthBaseOrigin(prodApexEnv);
      expect(prodApexBase).toBe("https://safihub.cd");
      expect(resolvePasskeyRpId(prodApexBase)).toBe("safihub.cd");
      expect(resolveTrustedOrigins(prodApexEnv)).toEqual(
        expect.arrayContaining(["https://safihub.cd", "https://www.safihub.cd"])
      );
      expect(resolvePasskeyOrigins(prodApexEnv)).toEqual(
        expect.arrayContaining(["https://safihub.cd", "https://www.safihub.cd"])
      );

      const prodWwwEnv = {
        NODE_ENV: "production",
        BETTER_AUTH_URL: "https://www.safihub.cd",
      };
      const prodWwwBase = resolveAuthBaseOrigin(prodWwwEnv);
      expect(resolvePasskeyRpId(prodWwwBase)).toBe("safihub.cd");
      expect(resolvePasskeyOrigins(prodWwwEnv)).toEqual(
        expect.arrayContaining(["https://www.safihub.cd", "https://safihub.cd"])
      );

      const previewEnv = {
        NODE_ENV: "production",
        VERCEL_ENV: "preview",
        VERCEL_BRANCH_URL: "safihub-git-feat.vercel.app",
        BETTER_AUTH_URL: "https://safihub.cd",
      };
      const previewBase = resolveAuthBaseOrigin(previewEnv);
      expect(previewBase).toBe("https://safihub-git-feat.vercel.app");
      expect(resolvePasskeyRpId(previewBase)).toBe(
        "safihub-git-feat.vercel.app"
      );
      const previewPasskeyOrigins = resolvePasskeyOrigins(previewEnv) ?? [];
      expect(previewPasskeyOrigins).toContain(
        "https://safihub-git-feat.vercel.app"
      );
      expect(previewPasskeyOrigins).not.toContain(
        "https://www.safihub-git-feat.vercel.app"
      );

      const devEnv = {
        NODE_ENV: "development",
        BETTER_AUTH_URL: "http://localhost:3000",
      };
      expect(resolveTrustedOrigins(devEnv)).toContain("http://localhost:*");
      expect(resolvePasskeyOrigins(devEnv)).toBeUndefined();
    });

    it("completes end-to-end passkey registration across www sibling and alternate dev port while rejecting untrusted origins", async () => {
      const encodeCborHeader = (major: number, length: number): Buffer => {
        const prefix = major << 5;
        if (length < 24) return Buffer.from([prefix | length]);
        if (length < 256) return Buffer.from([prefix | 24, length]);
        const out = Buffer.alloc(3);
        out[0] = prefix | 25;
        out.writeUInt16BE(length, 1);
        return out;
      };

      const encodeCbor = (value: unknown): Buffer => {
        if (typeof value === "number") {
          if (value >= 0) return encodeCborHeader(0, value);
          return encodeCborHeader(1, -1 - value);
        }
        if (Buffer.isBuffer(value) || value instanceof Uint8Array) {
          const buf = Buffer.from(value);
          return Buffer.concat([encodeCborHeader(2, buf.length), buf]);
        }
        if (typeof value === "string") {
          const buf = Buffer.from(value, "utf8");
          return Buffer.concat([encodeCborHeader(3, buf.length), buf]);
        }
        if (value instanceof Map) {
          const parts: Buffer[] = [encodeCborHeader(5, value.size)];
          for (const [k, v] of value.entries()) {
            parts.push(encodeCbor(k), encodeCbor(v));
          }
          return Buffer.concat(parts);
        }
        throw new Error(`Unsupported CBOR test value: ${typeof value}`);
      };

      const buildAttestationPayload = (
        challenge: string,
        origin: string,
        rpId: string
      ) => {
        const { publicKey } = crypto.generateKeyPairSync("ec", {
          namedCurve: "P-256",
        });
        const jwk = publicKey.export({ format: "jwk" });
        const coseKey = encodeCbor(
          new Map<unknown, unknown>([
            [1, 2],
            [3, -7],
            [-1, 1],
            [-2, Buffer.from(jwk.x!, "base64url")],
            [-3, Buffer.from(jwk.y!, "base64url")],
          ])
        );
        const rpIdHash = crypto.createHash("sha256").update(rpId).digest();
        const credId = crypto.randomBytes(32);
        const credIdLen = Buffer.alloc(2);
        credIdLen.writeUInt16BE(credId.length, 0);
        const authData = Buffer.concat([
          rpIdHash,
          Buffer.from([0x45]),
          Buffer.alloc(4),
          Buffer.alloc(16),
          credIdLen,
          credId,
          coseKey,
        ]);
        const attObj = encodeCbor(
          new Map<unknown, unknown>([
            ["fmt", "none"],
            ["attStmt", new Map()],
            ["authData", authData],
          ])
        );
        const clientDataJSON = Buffer.from(
          JSON.stringify({
            type: "webauthn.create",
            challenge,
            origin,
            crossOrigin: false,
          })
        );
        const credIdB64 = credId.toString("base64url");
        return {
          id: credIdB64,
          rawId: credIdB64,
          type: "public-key",
          response: {
            clientDataJSON: clientDataJSON.toString("base64url"),
            attestationObject: attObj.toString("base64url"),
            transports: ["internal"],
          },
        };
      };

      const runRegistration = async (opts: {
        env: Parameters<typeof resolveAuthBaseOrigin>[0];
        requestOrigin: string;
      }) => {
        const store = {
          user: [],
          session: [],
          account: [],
          verification: [],
          passkey: [],
        };
        const baseOrigin = resolveAuthBaseOrigin(opts.env);
        const passkeyOrigins = resolvePasskeyOrigins(opts.env);
        const rpID = resolvePasskeyRpId(baseOrigin);
        const instance = betterAuth({
          secret: "test_secret_32_characters_long_123456",
          baseURL: baseOrigin,
          trustedOrigins: resolveTrustedOrigins(opts.env),
          advanced: {
            disableOriginCheck: false,
            disableCSRFCheck: false,
          },
          database: memoryAdapter(store),
          emailAndPassword: { enabled: true },
          session: { freshAge: 0 },
          plugins: [
            passkey({
              rpID,
              rpName: "SafiHub",
              ...(passkeyOrigins ? { origin: passkeyOrigins } : {}),
            }),
          ],
        });

        const signUpRes = await instance.handler(
          new Request(`${baseOrigin}/api/auth/sign-up/email`, {
            method: "POST",
            headers: {
              "content-type": "application/json",
              origin: baseOrigin,
            },
            body: JSON.stringify({
              email: "passkey-e2e@example.com",
              password: "Password123!",
              name: "Passkey Tester",
            }),
          })
        );
        expect(signUpRes.status).toBe(200);
        const sessionCookies = signUpRes.headers
          .getSetCookie()
          .map((c) => c.split(";")[0]);

        const genRes = await instance.handler(
          new Request(`${baseOrigin}/api/auth/passkey/generate-register-options`, {
            method: "GET",
            headers: {
              cookie: sessionCookies.join("; "),
              origin: opts.requestOrigin,
            },
          })
        );
        expect(genRes.status).toBe(200);
        const genCookies = genRes.headers
          .getSetCookie()
          .map((c) => c.split(";")[0]);
        const regOptions = (await genRes.json()) as {
          challenge: string;
          rp: { id: string };
        };
        expect(regOptions.rp.id).toBe(rpID);

        const verifyRes = await instance.handler(
          new Request(`${baseOrigin}/api/auth/passkey/verify-registration`, {
            method: "POST",
            headers: {
              "content-type": "application/json",
              cookie: [...sessionCookies, ...genCookies].join("; "),
              origin: opts.requestOrigin,
            },
            body: JSON.stringify({
              response: buildAttestationPayload(
                regOptions.challenge,
                opts.requestOrigin,
                rpID
              ),
              name: "Test Device",
            }),
          })
        );

        return { verifyRes, store };
      };

      // 1. Production apex config accepting registration from www. sibling
      const wwwResult = await runRegistration({
        env: { NODE_ENV: "production", BETTER_AUTH_URL: "https://safihub.cd" },
        requestOrigin: "https://www.safihub.cd",
      });
      expect(wwwResult.verifyRes.status).toBe(200);
      expect(wwwResult.store.passkey).toHaveLength(1);

      // 2. Development config accepting registration from alternate localhost port
      const devAltPortResult = await runRegistration({
        env: { NODE_ENV: "development", BETTER_AUTH_URL: "http://localhost:3000" },
        requestOrigin: "http://localhost:3002",
      });
      expect(devAltPortResult.verifyRes.status).toBe(200);
      expect(devAltPortResult.store.passkey).toHaveLength(1);

      // 3. Untrusted origin rejected with 403
      const untrustedResult = await runRegistration({
        env: { NODE_ENV: "production", BETTER_AUTH_URL: "https://safihub.cd" },
        requestOrigin: "https://evil.example",
      });
      expect(untrustedResult.verifyRes.status).toBe(403);
      expect(untrustedResult.store.passkey).toHaveLength(0);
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
