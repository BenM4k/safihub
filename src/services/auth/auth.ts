import "server-only";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { admin } from "better-auth/plugins/admin";
import { captcha } from "better-auth/plugins";
import { nextCookies } from "better-auth/next-js";
import { passkey, getAuthenticatorName } from "@better-auth/passkey";
import { db, schema } from "@/dal";
import { sendPasswordResetEmail, sendVerificationEmail } from "@/services/email";

import { ac, roles } from "./permissions";

function getAuthSecret(): string {
  if (process.env.NODE_ENV === "production") {
    if (!process.env.BETTER_AUTH_SECRET) {
      throw new Error(
        "BETTER_AUTH_SECRET environment variable is missing in production. Application startup aborted."
      );
    }
    return process.env.BETTER_AUTH_SECRET;
  }
  return (
    process.env.BETTER_AUTH_SECRET ||
    "default_dev_secret_must_be_overridden_in_production_32chars"
  );
}

function getBaseOrigin(): string {
  const raw = process.env.BETTER_AUTH_URL || process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  try {
    return new URL(raw).origin;
  } catch {
    return "http://localhost:3000";
  }
}

function getTrustedOrigins(): string[] {
  const candidates = [
    process.env.BETTER_AUTH_URL,
    process.env.NEXT_PUBLIC_APP_URL,
    ...(process.env.NODE_ENV !== "production"
      ? [
          "http://localhost:3000",
          "http://localhost:3001",
          "http://127.0.0.1:3000",
          "http://127.0.0.1:3001",
        ]
      : []),
  ];
  const origins = new Set<string>();
  for (const candidate of candidates) {
    if (!candidate) continue;
    try {
      origins.add(new URL(candidate).origin);
    } catch {
      // Ignore malformed env origin
    }
  }
  return [...origins];
}

function getPasskeyRpId(origin: string): string {
  try {
    return new URL(origin).hostname;
  } catch {
    return "localhost";
  }
}

const baseOrigin = getBaseOrigin();
const trustedOrigins = getTrustedOrigins();
const turnstileSecretKey = process.env.TURNSTILE_SECRET_KEY?.trim();

/**
 * SafiHub Better Auth server instance.
 * Configured with Drizzle PostgreSQL adapter, email+password sign-in,
 * session persistence (freshAge: 0), admin plugin, and custom user fields.
 *
 * NOTE: The phoneNumber plugin is kept out of the first release version to avoid
 * expensive SMS OTP infrastructure before launch, as decided in product-spec.md.
 * The plugin architecture below is structured so enabling it requires only importing
 * `phoneNumber` from "better-auth/plugins/phone-number" and adding it to the plugins array.
 */
export const auth = betterAuth({
  secret: getAuthSecret(),
  baseURL: baseOrigin,
  trustedOrigins,
  advanced: {
    ipAddress: {
      ipAddressHeaders: [
        "cf-connecting-ip",
        "x-vercel-forwarded-for",
        "x-real-ip",
        "x-forwarded-for",
      ],
    },
  },
  rateLimit: {
    enabled: process.env.NODE_ENV !== "test",
    window: 60,
    max: 60,
    customRules: {
      "/sign-in/email": { window: 60, max: 10 },
      "/sign-up/email": { window: 60, max: 5 },
      "/request-password-reset": { window: 60, max: 5 },
      "/reset-password": { window: 60, max: 5 },
      "/passkey/generate-authenticate-options": { window: 60, max: 20 },
      "/passkey/verify-authentication": { window: 60, max: 15 },
    },
  },
  database: drizzleAdapter(db, {
    provider: "pg",
    schema: {
      user: schema.user,
      session: schema.session,
      account: schema.account,
      verification: schema.verification,
      passkey: schema.passkey,
    },
  }),
  session: {
    freshAge: 0,
    cookieCache: {
      enabled: true,
      maxAge: 5 * 60, // 5 minutes signed cookie cache to avoid DB round-trips on refreshes
    },
  },
  emailVerification: {
    sendVerificationEmail: async ({ user, url, token }) => {
      await sendVerificationEmail({
        email: user.email,
        name: user.name,
        verificationUrl: url,
        token,
      });
    },
    sendOnSignUp: true,
    sendOnSignIn: true,
    autoSignInAfterVerification: true,
  },
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: true,
    autoSignIn: false,
    sendResetPassword: async ({ user, url, token }) => {
      await sendPasswordResetEmail({
        email: user.email,
        resetUrl: url,
        token,
      });
    },
  },
  user: {
    additionalFields: {
      contactPhone: {
        type: "string",
        required: false,
        input: true,
        returned: true,
      },
      isGuest: {
        type: "boolean",
        required: false,
        defaultValue: false,
        input: false,
        returned: true,
      },
      status: {
        type: "string",
        required: false,
        defaultValue: "active",
        input: false,
        returned: true,
      },
      mustChangePassword: {
        type: "boolean",
        required: false,
        defaultValue: false,
        input: false,
        returned: true,
      },
    },
  },
  databaseHooks: {
    session: {
      create: {
        before: async (session) => {
          const userRecord = await db.query.user.findFirst({
            where: (users, { eq }) => eq(users.id, session.userId),
          });
          if (userRecord?.status === "blocked" || userRecord?.banned) {
            throw new Error("Account is blocked. Please contact support.");
          }
          if (userRecord && !userRecord.isGuest && !userRecord.emailVerified) {
            throw new Error("EMAIL_NOT_VERIFIED");
          }
        },
      },
    },
  },
  plugins: [
    admin({
      defaultRole: "customer",
      adminRoles: ["admin"],
      ac,
      roles,
      bannedUserMessage: "Account is blocked. Please contact support.",
    }),
    passkey({
      rpID: getPasskeyRpId(baseOrigin),
      rpName: "SafiHub",
      origin: trustedOrigins.length > 0 ? trustedOrigins : baseOrigin,
      registration: {
        afterVerification: async ({ verification }) => ({
          name: getAuthenticatorName(verification.registrationInfo?.aaguid),
        }),
      },
    }),
    ...(turnstileSecretKey && process.env.NODE_ENV !== "test"
      ? [
          captcha({
            provider: "cloudflare-turnstile",
            secretKey: turnstileSecretKey,
            endpoints: [
              "/sign-up/email",
              "/sign-in/email",
              "/request-password-reset",
            ],
          }),
        ]
      : []),
    nextCookies(),
  ],
});

export type Auth = typeof auth;
