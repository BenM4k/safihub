"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { getTranslations } from "next-intl/server";
import { getCurrentUser } from "@/services/auth";
import { CACHE_TAGS } from "@/lib/cache-tags";
import { getCachedNeighborhoods } from "@/lib/cached-data";
import { resolvePublicErrorKey } from "@/lib/errors/public-error-keys";
import {
  addressCreateSchema,
  addressUpdateSchema,
  profileUpdateSchema,
  uuidIdSchema,
} from "@/lib/validations/account.schema";
import {
  addCustomerAddress,
  editCustomerAddress,
  makeDefaultCustomerAddress,
  removeCustomerAddress,
  updateCustomerProfileInfo,
} from "@/services/customer/account.service";

export interface AccountActionState {
  success: boolean;
  message?: string;
  error?: string;
}

async function isServedNeighborhood(neighborhoodId: string): Promise<boolean> {
  const neighborhoods = await getCachedNeighborhoods();
  return neighborhoods.some(
    (n) => n.id === neighborhoodId && n.status === "served"
  );
}

export async function updateProfileAction(
  _prevState: AccountActionState,
  formData: FormData
): Promise<AccountActionState> {
  const [t, tErrors] = await Promise.all([
    getTranslations("account"),
    getTranslations("errors"),
  ]);
  const user = await getCurrentUser({ fresh: true });
  if (!user) {
    return { success: false, error: t("unauthorized") };
  }

  const parsed = profileUpdateSchema.safeParse({
    name: formData.get("name")?.toString() ?? "",
    contactPhone: formData.get("contactPhone")?.toString() ?? "",
  });

  if (!parsed.success) {
    const field = parsed.error.issues[0]?.path[0];
    if (field === "name") {
      return { success: false, error: t("nameRequired") };
    }
    if (field === "contactPhone") {
      return { success: false, error: t("phoneRequired") };
    }
    return { success: false, error: tErrors("invalidInput") };
  }

  const res = await updateCustomerProfileInfo(user.id, parsed.data);
  if (!res.ok) {
    return {
      success: false,
      error: tErrors(resolvePublicErrorKey(res.error, "generic")),
    };
  }

  revalidateTag(CACHE_TAGS.userSession(user.id), "max");
  revalidatePath("/account");
  return { success: true, message: t("profileSuccess") };
}

export async function createAddressAction(
  _prevState: AccountActionState,
  formData: FormData
): Promise<AccountActionState> {
  const [t, tErrors] = await Promise.all([
    getTranslations("account"),
    getTranslations("errors"),
  ]);
  const user = await getCurrentUser({ fresh: true });
  if (!user) {
    return { success: false, error: t("unauthorized") };
  }

  const parsed = addressCreateSchema.safeParse({
    label: formData.get("label")?.toString() ?? null,
    neighborhoodId: formData.get("neighborhoodId")?.toString() ?? "",
    landmark: formData.get("landmark")?.toString() ?? "",
    phone: formData.get("phone")?.toString() ?? "",
    isDefault: formData.get("isDefault") === "true",
  });

  if (!parsed.success) {
    const field = parsed.error.issues[0]?.path[0];
    if (field === "neighborhoodId") {
      return { success: false, error: t("neighborhoodRequired") };
    }
    if (field === "landmark") {
      return { success: false, error: t("landmarkRequired") };
    }
    if (field === "phone") {
      return { success: false, error: t("addressPhoneRequired") };
    }
    return { success: false, error: tErrors("invalidInput") };
  }

  const served = await isServedNeighborhood(parsed.data.neighborhoodId);
  if (!served) {
    return { success: false, error: t("neighborhoodNotServed") };
  }

  const res = await addCustomerAddress(user.id, parsed.data);
  if (!res.ok) {
    return {
      success: false,
      error: tErrors(resolvePublicErrorKey(res.error, "generic")),
    };
  }

  revalidatePath("/account");
  return { success: true, message: t("addressCreated") };
}

export async function updateAddressAction(
  addressId: string,
  formData: FormData
): Promise<AccountActionState> {
  const [t, tErrors] = await Promise.all([
    getTranslations("account"),
    getTranslations("errors"),
  ]);
  const user = await getCurrentUser({ fresh: true });
  if (!user) {
    return { success: false, error: t("unauthorized") };
  }

  const rawNeighborhoodId = formData.get("neighborhoodId")?.toString();
  const rawLandmark = formData.get("landmark")?.toString();
  const rawPhone = formData.get("phone")?.toString();
  const rawLabel = formData.has("label")
    ? (formData.get("label")?.toString() ?? null)
    : undefined;
  const rawIsDefault = formData.has("isDefault")
    ? formData.get("isDefault") === "true"
    : undefined;

  const parsed = addressUpdateSchema.safeParse({
    addressId,
    label: rawLabel,
    neighborhoodId: rawNeighborhoodId || undefined,
    landmark: rawLandmark !== undefined ? rawLandmark : undefined,
    phone: rawPhone !== undefined ? rawPhone : undefined,
    isDefault: rawIsDefault,
  });

  if (!parsed.success) {
    const field = parsed.error.issues[0]?.path[0];
    if (field === "neighborhoodId") {
      return { success: false, error: t("neighborhoodRequired") };
    }
    if (field === "landmark") {
      return { success: false, error: t("landmarkRequired") };
    }
    if (field === "phone") {
      return { success: false, error: t("addressPhoneRequired") };
    }
    return { success: false, error: tErrors("invalidInput") };
  }

  if (parsed.data.neighborhoodId) {
    const served = await isServedNeighborhood(parsed.data.neighborhoodId);
    if (!served) {
      return { success: false, error: t("neighborhoodNotServed") };
    }
  }

  const res = await editCustomerAddress(user.id, parsed.data.addressId, {
    label: parsed.data.label,
    neighborhoodId: parsed.data.neighborhoodId,
    landmark: parsed.data.landmark,
    phone: parsed.data.phone,
    isDefault: parsed.data.isDefault,
  });

  if (!res.ok) {
    const errorMessage =
      res.error === "NOT_FOUND"
        ? t("addressNotFound")
        : tErrors(resolvePublicErrorKey(res.error, "generic"));
    return { success: false, error: errorMessage };
  }

  revalidatePath("/account");
  return { success: true, message: t("addressUpdated") };
}

export async function deleteAddressAction(
  addressId: string
): Promise<AccountActionState> {
  const [t, tErrors] = await Promise.all([
    getTranslations("account"),
    getTranslations("errors"),
  ]);
  const user = await getCurrentUser({ fresh: true });
  if (!user) {
    return { success: false, error: t("unauthorized") };
  }

  const parsedId = uuidIdSchema.safeParse(addressId);
  if (!parsedId.success) {
    return { success: false, error: tErrors("invalidInput") };
  }

  const res = await removeCustomerAddress(user.id, parsedId.data);
  if (!res.ok) {
    const errorMessage =
      res.error === "NOT_FOUND"
        ? t("addressNotFound")
        : tErrors(resolvePublicErrorKey(res.error, "generic"));
    return { success: false, error: errorMessage };
  }

  revalidatePath("/account");
  return { success: true, message: t("addressDeleted") };
}

export async function setDefaultAddressAction(
  addressId: string
): Promise<AccountActionState> {
  const [t, tErrors] = await Promise.all([
    getTranslations("account"),
    getTranslations("errors"),
  ]);
  const user = await getCurrentUser({ fresh: true });
  if (!user) {
    return { success: false, error: t("unauthorized") };
  }

  const parsedId = uuidIdSchema.safeParse(addressId);
  if (!parsedId.success) {
    return { success: false, error: tErrors("invalidInput") };
  }

  const res = await makeDefaultCustomerAddress(user.id, parsedId.data);
  if (!res.ok) {
    const errorMessage =
      res.error === "NOT_FOUND"
        ? t("addressNotFound")
        : tErrors(resolvePublicErrorKey(res.error, "generic"));
    return { success: false, error: errorMessage };
  }

  revalidatePath("/account");
  return { success: true, message: t("addressSetDefault") };
}
