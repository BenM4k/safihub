import "server-only";
import {
  createCustomerAddress,
  deleteCustomerAddress,
  getCustomerAddresses,
  getUserById,
  getUserConsents,
  recordConsent,
  setDefaultCustomerAddress,
  updateCustomerAddress,
  updateCustomerProfile,
  type ConsentDocumentType,
  type CustomerAddressRecord,
} from "@/dal";
import { err, ok, type Result } from "@/lib/result";

/**
 * Returns saved delivery addresses for an authenticated customer.
 */
export async function getCustomerSavedAddresses(
  userId: string
): Promise<CustomerAddressRecord[]> {
  return getCustomerAddresses(userId);
}

export async function getCustomerAccountData(userId: string): Promise<
  Result<{
    user: {
      id: string;
      name: string;
      email: string;
      contactPhone: string | null;
      role: string | null;
      createdAt: Date;
    };
    addresses: CustomerAddressRecord[];
    consents: Array<{
      id: string;
      document: ConsentDocumentType;
      version: string;
      acceptedAt: Date;
    }>;
  }>
> {
  const user = await getUserById(userId);
  if (!user) {
    return err("NOT_FOUND");
  }

  const [addresses, consents] = await Promise.all([
    getCustomerAddresses(userId),
    getUserConsents(userId),
  ]);

  return ok({
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      contactPhone: user.contactPhone,
      role: user.role,
      createdAt: user.createdAt,
    },
    addresses,
    consents,
  });
}

export async function updateCustomerProfileInfo(
  userId: string,
  data: { name?: string; contactPhone?: string }
): Promise<Result<void>> {
  if (data.name !== undefined && data.name.trim().length === 0) {
    return err("INVALID_INPUT");
  }
  if (data.contactPhone !== undefined && data.contactPhone.trim().length === 0) {
    return err("INVALID_PHONE");
  }

  try {
    await updateCustomerProfile(userId, {
      name: data.name?.trim(),
      contactPhone: data.contactPhone?.trim(),
    });
    return ok(undefined);
  } catch {
    return err("SERVICE_UNAVAILABLE");
  }
}

export async function addCustomerAddress(
  userId: string,
  data: {
    label?: string | null;
    neighborhoodId: string;
    landmark: string;
    phone: string;
    isDefault?: boolean;
  }
): Promise<Result<CustomerAddressRecord>> {
  if (!data.landmark.trim()) {
    return err("INVALID_INPUT");
  }
  if (!data.phone.trim()) {
    return err("INVALID_PHONE");
  }
  if (!data.neighborhoodId) {
    return err("INVALID_NEIGHBORHOOD");
  }

  try {
    const created = await createCustomerAddress({
      userId,
      label: data.label?.trim() || null,
      neighborhoodId: data.neighborhoodId,
      landmark: data.landmark.trim(),
      phone: data.phone.trim(),
      isDefault: data.isDefault,
    });
    return ok(created);
  } catch {
    return err("SERVICE_UNAVAILABLE");
  }
}

export async function editCustomerAddress(
  userId: string,
  addressId: string,
  data: {
    label?: string | null;
    neighborhoodId?: string;
    landmark?: string;
    phone?: string;
    isDefault?: boolean;
  }
): Promise<Result<void>> {
  try {
    const updated = await updateCustomerAddress(addressId, userId, data);
    if (!updated) {
      return err("NOT_FOUND");
    }
    return ok(undefined);
  } catch {
    return err("SERVICE_UNAVAILABLE");
  }
}

export async function removeCustomerAddress(
  userId: string,
  addressId: string
): Promise<Result<void>> {
  try {
    const deleted = await deleteCustomerAddress(addressId, userId);
    if (!deleted) {
      return err("NOT_FOUND");
    }
    return ok(undefined);
  } catch {
    return err("SERVICE_UNAVAILABLE");
  }
}

export async function makeDefaultCustomerAddress(
  userId: string,
  addressId: string
): Promise<Result<void>> {
  try {
    const updated = await setDefaultCustomerAddress(addressId, userId);
    if (!updated) {
      return err("NOT_FOUND");
    }
    return ok(undefined);
  } catch {
    return err("SERVICE_UNAVAILABLE");
  }
}

export async function saveCustomerConsent(
  userId: string,
  document: ConsentDocumentType,
  version: string = "1.0"
): Promise<Result<void>> {
  const res = await recordConsent({ userId, document, version });
  if (!res.ok) {
    return err(res.error);
  }
  return ok(undefined);
}
