import "server-only";
import { and, asc, desc, eq, gt, inArray, isNotNull, isNull, ne, notInArray, or, sql } from "drizzle-orm";
import { db, schema } from "./db";
import { ok, err, type Result } from "@/lib/result";
import { sanitizeServiceError } from "@/lib/service-errors";

export type ConsentDocumentType = "terms" | "privacy" | "photos";

export interface GuestMergeResult {
  guestUserId: string;
  targetUserId: string;
  ordersMerged: number;
  addressesMerged: number;
}

/**
 * Retrieves a user by their unique primary key ID.
 */
export async function getUserById(
  id: string,
): Promise<typeof schema.user.$inferSelect | null> {
  const users = await db
    .select()
    .from(schema.user)
    .where(eq(schema.user.id, id))
    .limit(1);

  return users[0] ?? null;
}

/**
 * Retrieves a user by their unique email address.
 */
export async function getUserByEmail(
  email: string,
): Promise<typeof schema.user.$inferSelect | null> {
  const normalizedEmail = email.toLowerCase().trim();
  const users = await db
    .select()
    .from(schema.user)
    .where(eq(schema.user.email, normalizedEmail))
    .limit(1);

  return users[0] ?? null;
}

/**
 * Retrieves a user by their contact phone number.
 */
export async function getUserByContactPhone(
  phone: string,
): Promise<typeof schema.user.$inferSelect | null> {
  const normalizedPhone = phone.trim();
  const users = await db
    .select()
    .from(schema.user)
    .where(eq(schema.user.contactPhone, normalizedPhone))
    .limit(1);

  return users[0] ?? null;
}

/**
 * Finds an active customer matching the given 9-digit DRC national phone number.
 * Prioritizes registered (non-guest) accounts over the most recently updated guest profile,
 * and returns a restricted projection without email, phone, or credentials.
 */
export async function findCustomerByNationalPhone(
  nationalDigits: string,
): Promise<{ id: string; name: string; isGuest: boolean } | null> {
  if (!/^[89]\d{8}$/.test(nationalDigits)) {
    return null;
  }

  const normalizedCandidates = [
    nationalDigits,
    `0${nationalDigits}`,
    `243${nationalDigits}`,
    `00243${nationalDigits}`,
  ];

  const [row] = await db
    .select({
      id: schema.user.id,
      name: schema.user.name,
      isGuest: schema.user.isGuest,
    })
    .from(schema.user)
    .where(
      and(
        isNotNull(schema.user.contactPhone),
        inArray(
          sql<string>`regexp_replace(${schema.user.contactPhone}, '\\D', '', 'g')`,
          normalizedCandidates,
        ),
        eq(schema.user.role, "customer"),
        notInArray(schema.user.status, ["merged", "blocked"]),
        or(isNull(schema.user.banned), eq(schema.user.banned, false)),
      ),
    )
    .orderBy(asc(schema.user.isGuest), desc(schema.user.updatedAt))
    .limit(1);

  return row ?? null;
}

/**
 * Records an audit consent document acceptance for a user.
 */
export async function recordConsent({
  userId,
  document,
  version = "1.0",
}: {
  userId: string;
  document: ConsentDocumentType;
  version?: string;
}): Promise<Result<typeof schema.consents.$inferSelect>> {
  try {
    const existing = await db
      .select()
      .from(schema.consents)
      .where(eq(schema.consents.userId, userId));

    const alreadyAccepted = existing.find(
      (c) => c.document === document && c.version === version,
    );

    if (alreadyAccepted) {
      return ok(alreadyAccepted);
    }

    const [inserted] = await db
      .insert(schema.consents)
      .values({
        id: crypto.randomUUID(),
        userId,
        document,
        version,
      })
      .returning();

    if (!inserted) {
      return err("Failed to record consent in database.");
    }

    return ok(inserted);
  } catch (error) {
    return err(
      error instanceof Error
        ? error.message
        : "Database error recording consent.",
    );
  }
}

/**
 * Retrieves all recorded consents for a given user.
 */
export async function getUserConsents(
  userId: string,
): Promise<Array<typeof schema.consents.$inferSelect>> {
  return db
    .select()
    .from(schema.consents)
    .where(eq(schema.consents.userId, userId));
}

/**
 * Creates a guest user with placeholder email, isGuest=true, and no login credentials.
 * Used for phone and WhatsApp manual orders entered by administrators.
 */
export async function createGuestUser({
  name = "Client Invité",
  phone,
}: {
  name?: string;
  phone: string;
}): Promise<Result<typeof schema.user.$inferSelect>> {
  try {
    const guestId = `usr_${crypto.randomUUID()}`;
    const placeholderEmail = `guest-${guestId}@guest.invalid`;

    const [created] = await db
      .insert(schema.user)
      .values({
        id: guestId,
        name: name.trim() || "Client Invité",
        email: placeholderEmail,
        emailVerified: false,
        role: "customer",
        isGuest: true,
        status: "active",
        contactPhone: phone.trim(),
      })
      .returning();

    if (!created) {
      return err("Failed to create guest user record.");
    }

    return ok(created);
  } catch (error) {
    return err(
      error instanceof Error
        ? error.message
        : "Database error creating guest user.",
    );
  }
}

/**
 * Merges a guest customer account into a registered authenticated account.
 * Reassigns past orders, customer addresses, and marks the guest record as merged.
 */
export async function mergeGuestUser({
  guestUserId,
  targetUserId,
  auditReason,
}: {
  guestUserId: string;
  targetUserId: string;
  auditReason?: string;
}): Promise<Result<GuestMergeResult>> {
  try {
    if (guestUserId === targetUserId) {
      return err("Cannot merge a user account into itself.");
    }

    return await db.transaction(async (tx) => {
      const [guestUser] = await tx
        .select({
          id: schema.user.id,
          role: schema.user.role,
          isGuest: schema.user.isGuest,
          status: schema.user.status,
          banned: schema.user.banned,
        })
        .from(schema.user)
        .where(eq(schema.user.id, guestUserId))
        .for("update")
        .limit(1);

      if (!guestUser) {
        return err(`Guest user with ID ${guestUserId} not found.`);
      }

      if (guestUser.role !== "customer" || !guestUser.isGuest) {
        return err(`User ${guestUserId} is not a guest customer account.`);
      }

      const [targetUser] = await tx
        .select({
          id: schema.user.id,
          role: schema.user.role,
          isGuest: schema.user.isGuest,
          status: schema.user.status,
          banned: schema.user.banned,
        })
        .from(schema.user)
        .where(eq(schema.user.id, targetUserId))
        .for("update")
        .limit(1);

      if (!targetUser) {
        return err(`Target user with ID ${targetUserId} not found.`);
      }

      if (
        targetUser.role !== "customer" ||
        targetUser.isGuest ||
        targetUser.status !== "active" ||
        targetUser.banned
      ) {
        return err(`Target user ${targetUserId} is not an active registered customer account.`);
      }

      // 1. Reassign orders from guest customer to registered user
      const updatedOrders = await tx
        .update(schema.orders)
        .set({ customerId: targetUserId })
        .where(eq(schema.orders.customerId, guestUserId))
        .returning({ id: schema.orders.id });

      // 2. Reassign saved customer addresses
      const updatedAddresses = await tx
        .update(schema.customerAddresses)
        .set({ userId: targetUserId })
        .where(eq(schema.customerAddresses.userId, guestUserId))
        .returning({ id: schema.customerAddresses.id });

      // 3. Mark the guest account as merged and blocked from further orders, and revoke sessions
      await tx
        .update(schema.user)
        .set({
          isGuest: false,
          status: "merged",
          banned: true,
          banReason:
            auditReason || `Merged into registered account ${targetUserId}`,
          updatedAt: new Date(),
        })
        .where(eq(schema.user.id, guestUserId));

      await tx.delete(schema.session).where(eq(schema.session.userId, guestUserId));

      return ok({
        guestUserId,
        targetUserId,
        ordersMerged: updatedOrders.length,
        addressesMerged: updatedAddresses.length,
      });
    });
  } catch (error) {
    return err(
      error instanceof Error
        ? error.message
        : "Database error merging guest user.",
    );
  }
}

/**
 * Updates or creates credential account password for a user.
 */
export async function setUserPasswordCredential({
  userId,
  hashedPassword,
  operatorId,
  requireCustomerRole,
}: {
  userId: string;
  hashedPassword: string;
  operatorId?: string;
  requireCustomerRole?: boolean;
}): Promise<Result<boolean>> {
  try {
    return await db.transaction(async (tx) => {
      const [targetUser] = await tx
        .select({ id: schema.user.id, role: schema.user.role })
        .from(schema.user)
        .where(eq(schema.user.id, userId))
        .for("update")
        .limit(1);

      if (!targetUser) {
        return err("Utilisateur introuvable");
      }

      if (requireCustomerRole && targetUser.role !== "customer") {
        return err("Cette action est réservée aux comptes clients.");
      }

      if (
        operatorId &&
        targetUser.role === "admin" &&
        targetUser.id !== operatorId
      ) {
        return err(
          "Impossible de réinitialiser le mot de passe d'un autre administrateur."
        );
      }

      const [credentialAccount] = await tx
        .select({ id: schema.account.id })
        .from(schema.account)
        .where(
          and(
            eq(schema.account.userId, userId),
            eq(schema.account.providerId, "credential")
          )
        )
        .limit(1);

      if (credentialAccount) {
        await tx
          .update(schema.account)
          .set({ password: hashedPassword })
          .where(eq(schema.account.id, credentialAccount.id));
      } else {
        await tx.insert(schema.account).values({
          id: crypto.randomUUID(),
          userId,
          accountId: userId,
          providerId: "credential",
          password: hashedPassword,
        });
      }

      return ok(true);
    });
  } catch (error) {
    return err(
      sanitizeServiceError(
        error,
        "Échec de la mise à jour du mot de passe.",
        "setUserPasswordCredential"
      )
    );
  }
}

/**
 * Blocks a user account: marks status as blocked, sets banned=true,
 * and immediately revokes all active sessions.
 */
export async function blockUserAccount({
  userId,
  reason = "Compte bloqué par l'administrateur",
}: {
  userId: string;
  reason?: string;
}): Promise<Result<typeof schema.user.$inferSelect>> {
  try {
    return await db.transaction(async (tx) => {
      const [updated] = await tx
        .update(schema.user)
        .set({
          status: "blocked",
          banned: true,
          banReason: reason,
        })
        .where(eq(schema.user.id, userId))
        .returning();

      if (!updated) {
        return err("Utilisateur introuvable.");
      }

      // Revoke all active sessions atomically
      await tx.delete(schema.session).where(eq(schema.session.userId, userId));

      return ok(updated);
    });
  } catch (error) {
    return err(
      error instanceof Error
        ? error.message
        : "Erreur de base de données lors du blocage.",
    );
  }
}

/**
 * Unblocks a user account: restores status to active and lifts ban.
 */
export async function unblockUserAccount(
  userId: string,
): Promise<Result<typeof schema.user.$inferSelect>> {
  try {
    const [updated] = await db
      .update(schema.user)
      .set({
        status: "active",
        banned: false,
        banReason: null,
        banExpires: null,
      })
      .where(eq(schema.user.id, userId))
      .returning();

    if (!updated) {
      return err("Utilisateur introuvable.");
    }

    return ok(updated);
  } catch (error) {
    return err(
      error instanceof Error
        ? error.message
        : "Erreur de base de données lors du déblocage.",
    );
  }
}

/**
 * Updates a user's role in the database.
 */
export async function updateUserRole({
  userId,
  role,
}: {
  userId: string;
  role: string;
}): Promise<Result<typeof schema.user.$inferSelect>> {
  try {
    const [updated] = await db
      .update(schema.user)
      .set({ role })
      .where(eq(schema.user.id, userId))
      .returning();

    if (!updated) {
      return err("Utilisateur introuvable.");
    }

    return ok(updated);
  } catch (error) {
    return err(
      error instanceof Error ? error.message : "Erreur de mise à jour du rôle.",
    );
  }
}

/**
 * Checks whether a given contact phone number or email address is associated
 * with a blocked or banned account.
 */
export async function isPhoneOrEmailBlocked(params: {
  phone?: string;
  email?: string;
}): Promise<boolean> {
  const conditions = [];
  if (params.phone?.trim()) {
    conditions.push(eq(schema.user.contactPhone, params.phone.trim()));
  }
  if (params.email?.trim()) {
    conditions.push(eq(schema.user.email, params.email.toLowerCase().trim()));
  }

  if (conditions.length === 0) return false;

  const users = await db
    .select({ status: schema.user.status, banned: schema.user.banned })
    .from(schema.user)
    .where(
      and(
        or(...conditions),
        ne(schema.user.status, "merged"),
        or(eq(schema.user.status, "blocked"), eq(schema.user.banned, true)),
      ),
    )
    .limit(1);

  return users.length > 0;
}

export interface UserSessionDTO {
  id: string;
  createdAt: Date;
  expiresAt: Date;
  ipAddress: string | null;
  userAgent: string | null;
}

/**
 * Retrieves all active sessions for a user, sorted newest first.
 */
export async function getUserActiveSessions(
  userId: string,
): Promise<UserSessionDTO[]> {
  const rows = await db
    .select({
      id: schema.session.id,
      createdAt: schema.session.createdAt,
      expiresAt: schema.session.expiresAt,
      ipAddress: schema.session.ipAddress,
      userAgent: schema.session.userAgent,
    })
    .from(schema.session)
    .where(
      and(
        eq(schema.session.userId, userId),
        gt(schema.session.expiresAt, new Date()),
      ),
    )
    .orderBy(desc(schema.session.createdAt));

  return rows;
}

/**
 * Revokes all sessions for a user except the currently active session.
 */
export async function revokeOtherUserSessions(
  userId: string,
  currentSessionId: string,
): Promise<number> {
  const result = await db
    .delete(schema.session)
    .where(
      and(
        eq(schema.session.userId, userId),
        ne(schema.session.id, currentSessionId),
      ),
    )
    .returning({ id: schema.session.id });

  return result.length;
}
