import "server-only";

import { findCustomerByNationalPhone } from "@/dal";
import { toDrcNationalDigits } from "@/lib/phone-utils";
import { ok, type Result } from "@/lib/result";

export interface PhoneCustomerMatch {
  id: string;
  firstName: string | null;
  isGuest: boolean;
}

const PLACEHOLDER_NAMES = new Set(["client invité", "client manuel"]);

/**
 * Resolves an active customer record matching a DRC phone number.
 * Returns only the first name (null for placeholder names) to protect privacy.
 */
export async function resolveCustomerByPhone(
  phone: string
): Promise<Result<PhoneCustomerMatch | null>> {
  const national = toDrcNationalDigits(phone);
  if (!national) {
    return ok(null);
  }

  const row = await findCustomerByNationalPhone(national);
  if (!row) {
    return ok(null);
  }

  const trimmedName = row.name.trim();
  const first = trimmedName.split(/\s+/)[0] ?? "";
  const firstName =
    !first || PLACEHOLDER_NAMES.has(trimmedName.toLowerCase()) ? null : first;

  return ok({
    id: row.id,
    firstName,
    isGuest: row.isGuest,
  });
}
